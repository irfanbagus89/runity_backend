import {
  Injectable,
  Inject,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { Pool } from 'pg';
import * as crypto from 'crypto';
import { Snap } from 'midtrans-client';
import { ConfigService } from '@nestjs/config';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { WebhookNotificationDto } from './dto/webhook-notification.dto';
import { TicketsService } from '../tickets/tickets.service';
import { randomString } from '../../common/utils/random-string.util';

@Injectable()
export class PaymentsService {
  private midtransClient: Snap;

  constructor(
    @Inject('DATABASE_POOL') private dbPool: Pool,
    private configService: ConfigService,
    private ticketsService: TicketsService,
  ) {
    this.midtransClient = new Snap({
      isProduction:
        this.configService.get<string>('MIDTRANS_IS_PRODUCTION') === 'true',
      serverKey: this.configService.get<string>('MIDTRANS_SERVER_KEY', ''),
      clientKey: this.configService.get<string>('MIDTRANS_CLIENT_KEY', ''),
    });
  }

  async createPayment(userId: string, createPaymentDto: CreatePaymentDto) {
    const client = await this.dbPool.connect();

    try {
      // Fetch user details for Midtrans customer_details
      const userResult = await client.query(
        'SELECT email, full_name FROM users WHERE id = $1',
        [userId],
      );
      const user = userResult.rows[0];

      if (!user) {
        throw new BadRequestException('User tidak ditemukan');
      }

      // Validate event
      const eventResult = await client.query<{
        id: string;
        title: string;
        price: number;
        quota: number;
        registered_count: number;
        status: string;
      }>(
        'SELECT id, title, price, quota, registered_count, status FROM events WHERE id = $1',
        [createPaymentDto.event_id],
      );
      const event = eventResult.rows[0];

      if (!event) {
        throw new BadRequestException('Event tidak ditemukan');
      }

      // Check availability
      if (event.registered_count + createPaymentDto.quantity > event.quota) {
        throw new BadRequestException('Kuota tidak tersedia');
      }

      // Check event status
      if (event.status !== 'OPEN_REGISTRATION') {
        throw new BadRequestException('Event tidak tersedia untuk pendaftaran');
      }

      // Generate order ID
      const orderId = `ORDER-${Date.now()}-${randomString(6)}`;

      // Calculate amount
      const amount = event.price * createPaymentDto.quantity;

      // Create transaction record
      const transactionResult = await client.query<{
        id: string;
        order_id: string;
        amount: number;
        expiry_date: Date;
      }>(
        `INSERT INTO transactions (user_id, event_id, order_id, amount, status, expiry_date)
         VALUES ($1, $2, $3, $4, 'PENDING', $5)
         RETURNING id, order_id, amount, expiry_date`,
        [
          userId,
          createPaymentDto.event_id,
          orderId,
          amount,
          new Date(Date.now() + 24 * 60 * 60 * 1000),
        ],
      );
      const transaction = transactionResult.rows[0];

      // Create Midtrans transaction
      const midtransTransaction = {
        transaction_details: {
          order_id: orderId,
          gross_amount: amount,
        },
        customer_details: {
          email: user.email || '',
          name: user.full_name || '',
        },
        item_details: [
          {
            id: event.id,
            price: event.price,
            quantity: createPaymentDto.quantity,
            name: event.title,
          },
        ],
        expiry: {
          unit: 'hours',
          duration: 24,
        },
      };

      // Get Snap Token using the correct Midtrans API method
      const snapTransaction = await this.midtransClient.createTransaction(
        midtransTransaction,
      );
      const snapToken = snapTransaction.token;
      const snapRedirectUrl = snapTransaction.redirect_url;

      return {
        transaction_id: transaction.id,
        order_id: orderId,
        amount: amount,
        expiry_date: transaction.expiry_date,
        snap_token: snapToken,
        snap_url: snapRedirectUrl,
      };
    } finally {
      client.release();
    }
  }

  async handleWebhook(notification: WebhookNotificationDto) {
    const client = await this.dbPool.connect();

    try {
      // Validate signature
      const isValid = this.validateSignature(notification);
      if (!isValid) {
        throw new UnauthorizedException('Invalid signature');
      }

      // Find transaction
      const transactionResult = await client.query<{
        id: string;
        user_id: string;
        event_id: string;
        order_id: string;
        amount: number;
        status: string;
      }>(
        'SELECT id, user_id, event_id, order_id, amount, status FROM transactions WHERE order_id = $1',
        [notification.order_id],
      );
      const transaction = transactionResult.rows[0];

      if (!transaction) {
        throw new BadRequestException('Transaction not found');
      }

      // Update status based on Midtrans status
      const statusMap: Record<string, string> = {
        pending: 'PENDING',
        settlement: 'SUCCESS',
        capture: 'SUCCESS',
        deny: 'FAILED',
        cancel: 'CANCELLED',
        expire: 'EXPIRED',
        refund: 'REFUNDED',
      };

      const newStatus = statusMap[notification.transaction_status];

      if (newStatus && newStatus !== transaction.status) {
        await client.query(
          `UPDATE transactions 
           SET status = $1, midtrans_transaction_id = $2, payment_method = $3, payment_date = $4, updated_at = NOW()
           WHERE id = $5`,
          [
            newStatus,
            notification.transaction_id || null,
            notification.payment_type || null,
            notification.transaction_time
              ? new Date(notification.transaction_time)
              : null,
            transaction.id,
          ],
        );

        // If success, generate tickets
        if (newStatus === 'SUCCESS') {
          await this.ticketsService.generateTickets(
            transaction.user_id,
            transaction.event_id,
            transaction.id,
            Math.floor(transaction.amount / 100000), // Assuming price is in cents, need to get actual price
          );
        }
      }

      return { success: true };
    } finally {
      client.release();
    }
  }

  async getPaymentStatus(orderId: string, userId: string) {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query<{
        id: string;
        order_id: string;
        midtrans_transaction_id: string | null;
        amount: number;
        status: string;
        payment_method: string | null;
        payment_date: Date | null;
        expiry_date: Date;
        user_id: string;
        event_id: string;
      }>('SELECT id, order_id, midtrans_transaction_id, amount, status, payment_method, payment_date, expiry_date, user_id, event_id FROM transactions WHERE order_id = $1 AND user_id = $2', [
        orderId,
        userId,
      ]);

      if (result.rows.length === 0) {
        throw new BadRequestException('Transaction not found');
      }

      const transaction = result.rows[0];

      // Get tickets for this transaction
      const ticketsResult = await client.query<{
        id: string;
        ticket_number: string;
        qr_code: string;
      }>(
        'SELECT id, ticket_number, qr_code FROM tickets WHERE transaction_id = $1',
        [transaction.id],
      );

      return {
        order_id: transaction.order_id,
        transaction_id: transaction.id,
        midtrans_transaction_id: transaction.midtrans_transaction_id,
        amount: transaction.amount,
        status: transaction.status,
        payment_method: transaction.payment_method,
        payment_date: transaction.payment_date,
        expiry_date: transaction.expiry_date,
        tickets: ticketsResult.rows.map((ticket) => ({
          id: ticket.id,
          ticket_number: ticket.ticket_number,
          qr_code: ticket.qr_code,
        })),
      };
    } finally {
      client.release();
    }
  }

  validateSignature(notification: WebhookNotificationDto): boolean {
    const orderId = notification.order_id;
    const statusCode = notification.status_code;
    const grossAmount = notification.gross_amount;
    const serverKey = this.configService.get<string>('MIDTRANS_SERVER_KEY');

    const signatureKey = crypto
      .createHash('sha512')
      .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
      .digest('hex');

    return signatureKey === notification.signature_key;
  }
}
