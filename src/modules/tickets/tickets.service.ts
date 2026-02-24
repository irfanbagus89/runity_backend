import { Injectable, NotFoundException, Inject, BadRequestException } from '@nestjs/common';
import { Pool } from 'pg';
import * as QRCode from 'qrcode';
import { randomString } from '../../common/utils/random-string.util';

@Injectable()
export class TicketsService {
  constructor(@Inject('DATABASE_POOL') private dbPool: Pool) {}

  async findById(id: string) {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query<{
        id: string;
        user_id: string;
        event_id: string;
        transaction_id: string;
        ticket_number: string;
        qr_code: string;
        status: string;
        checked_in_at: Date | null;
        created_at: Date;
      }>(
        'SELECT id, user_id, event_id, transaction_id, ticket_number, qr_code, status, checked_in_at, created_at FROM tickets WHERE id = $1',
        [id],
      );

      if (result.rows.length === 0) {
        throw new NotFoundException('Tiket tidak ditemukan');
      }

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async findByTicketNumber(ticketNumber: string) {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query<{
        id: string;
        user_id: string;
        event_id: string;
        transaction_id: string;
        ticket_number: string;
        qr_code: string;
        status: string;
        checked_in_at: Date | null;
        created_at: Date;
      }>(
        'SELECT id, user_id, event_id, transaction_id, ticket_number, qr_code, status, checked_in_at, created_at FROM tickets WHERE ticket_number = $1',
        [ticketNumber],
      );

      if (result.rows.length === 0) {
        throw new NotFoundException('Tiket tidak ditemukan');
      }

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async getTicketDetail(id: string, userId: string) {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query<{
        id: string;
        ticket_number: string;
        qr_code: string;
        status: string;
        checked_in_at: Date | null;
        event_id: string;
        event_title: string;
        event_date: Date;
        event_location: string;
        event_banner_url: string | null;
        transaction_id: string;
        order_id: string;
        amount: number;
        payment_date: Date | null;
        created_at: Date;
      }>(
        `
        SELECT 
          t.*,
          e.title as event_title,
          e.event_date,
          e.location as event_location,
          e.banner_url as event_banner_url,
          tr.id as transaction_id,
          tr.order_id,
          tr.amount,
          tr.payment_date
        FROM tickets t
        INNER JOIN events e ON t.event_id = e.id
        INNER JOIN transactions tr ON t.transaction_id = tr.id
        WHERE t.id = $1 AND t.user_id = $2
        `,
        [id, userId],
      );

      if (result.rows.length === 0) {
        throw new NotFoundException('Tiket tidak ditemukan');
      }

      const row = result.rows[0];

      return {
        id: row.id,
        ticket_number: row.ticket_number,
        qr_code: row.qr_code,
        status: row.status,
        checked_in_at: row.checked_in_at,
        event: {
          id: row.event_id,
          title: row.event_title,
          event_date: row.event_date,
          location: row.event_location,
          banner_url: row.event_banner_url,
        },
        transaction: {
          id: row.transaction_id,
          order_id: row.order_id,
          amount: row.amount,
          payment_date: row.payment_date,
        },
        created_at: row.created_at,
      };
    } finally {
      client.release();
    }
  }

  async validateTicket(ticketNumber: string) {
    const client = await this.dbPool.connect();

    try {
      const result = await client.query<{
        id: string;
        ticket_number: string;
        status: string;
        user_id: string;
        user_name: string;
        event_id: string;
        event_title: string;
        event_date: Date;
      }>(
        `
        SELECT 
          t.id,
          t.ticket_number,
          t.status,
          t.user_id,
          u.name as user_name,
          e.id as event_id,
          e.title as event_title,
          e.event_date
        FROM tickets t
        INNER JOIN users u ON t.user_id = u.id
        INNER JOIN events e ON t.event_id = e.id
        WHERE t.ticket_number = $1
        `,
        [ticketNumber],
      );

      if (result.rows.length === 0) {
        return {
          valid: false,
          ticket: null,
        };
      }

      const row = result.rows[0];

      return {
        valid: row.status === 'ACTIVE',
        ticket: {
          id: row.id,
          ticket_number: row.ticket_number,
          status: row.status,
          user: {
            name: row.user_name,
          },
          event: {
            title: row.event_title,
            event_date: row.event_date,
          },
        },
      };
    } finally {
      client.release();
    }
  }

  async checkIn(
    ticketNumber: string,
    userId: string,
    eventId: string,
  ) {
    const client = await this.dbPool.connect();

    try {
      // Check if user is admin of the community
      const adminCheck = await client.query(
        `
        SELECT ca.*
        FROM community_admins ca
        INNER JOIN events e ON ca.community_id = e.community_id
        WHERE ca.user_id = $1 AND e.id = $2
        `,
        [userId, eventId],
      );

      if (adminCheck.rows.length === 0) {
        throw new BadRequestException(
          'Anda bukan admin komunitas ini',
        );
      }

      // Get ticket
      const ticketResult = await client.query<{
        id: string;
        ticket_number: string;
        status: string;
        user_id: string;
        user_name: string;
        user_email: string;
      }>(
        `
        SELECT 
          t.id,
          t.ticket_number,
          t.status,
          t.user_id,
          u.name as user_name,
          u.email as user_email
        FROM tickets t
        INNER JOIN users u ON t.user_id = u.id
        WHERE t.ticket_number = $1
        `,
        [ticketNumber],
      );

      if (ticketResult.rows.length === 0) {
        throw new NotFoundException('Tiket tidak ditemukan');
      }

      const ticket = ticketResult.rows[0];

      // Check if ticket is already used
      if (ticket.status !== 'ACTIVE') {
        throw new BadRequestException(
          'Tiket sudah digunakan atau tidak aktif',
        );
      }

      // Update ticket status
      await client.query(
        'UPDATE tickets SET status = $1, checked_in_at = NOW() WHERE id = $2',
        ['USED', ticket.id],
      );

      return {
        ticket_id: ticket.id,
        ticket_number: ticket.ticket_number,
        status: 'USED',
        checked_in_at: new Date(),
        user: {
          name: ticket.user_name,
          email: ticket.user_email,
        },
      };
    } finally {
      client.release();
    }
  }

  async generateTickets(
    userId: string,
    eventId: string,
    transactionId: string,
    quantity: number,
  ) {
    const client = await this.dbPool.connect();

    try {
      const tickets: Array<{
        id: string;
        ticket_number: string;
        qr_code: string;
        status: string;
        created_at: Date;
      }> = [];

      for (let i = 0; i < quantity; i++) {
        const ticketNumber = `RUN-${new Date().getFullYear()}-${randomString(6)}`;
        const qrCode = await QRCode.toDataURL(ticketNumber);

        const ticketResult = await client.query<{
          id: string;
          ticket_number: string;
          qr_code: string;
          status: string;
          created_at: Date;
        }>(
          `INSERT INTO tickets (user_id, event_id, transaction_id, ticket_number, qr_code, status)
           VALUES ($1, $2, $3, $4, $5, 'ACTIVE')
           RETURNING id, ticket_number, qr_code, status, created_at`,
          [userId, eventId, transactionId, ticketNumber, qrCode],
        );

        tickets.push(ticketResult.rows[0]);
      }

      // Update event registered count
      await client.query(
        'UPDATE events SET registered_count = registered_count + $1 WHERE id = $2',
        [quantity, eventId],
      );

      return tickets;
    } finally {
      client.release();
    }
  }
}
