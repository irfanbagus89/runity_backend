import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { WebhookNotificationDto } from './dto/webhook-notification.dto';
import { JwtAuthGuard } from '../../common/guards';
import { CurrentUser } from '../../common/decorators';
import { ResponseDto } from '../../common';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Post('create')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Buat transaksi pembayaran tiket' })
  @ApiResponse({
    status: 201,
    description: 'Transaksi berhasil dibuat',
  })
  async createPayment(
    @CurrentUser('sub') userId: string,
    @Body() createPaymentDto: CreatePaymentDto,
  ) {
    const result = await this.paymentsService.createPayment(
      userId,
      createPaymentDto,
    );

    const response: ResponseDto<any> = {
      Data: result,
      Message: {
        code: 201,
        message: 'Transaksi berhasil dibuat',
      },
    };

    return response;
  }

  @Post('webhook')
  @ApiOperation({ summary: 'Webhook callback dari Midtrans' })
  @ApiResponse({
    status: 200,
    description: 'Webhook berhasil diproses',
  })
  async handleWebhook(@Body() notification: WebhookNotificationDto) {
    await this.paymentsService.handleWebhook(notification);

    const response: ResponseDto<null> = {
      Data: null,
      Message: {
        code: 200,
        message: 'Webhook berhasil diproses',
      },
    };

    return response;
  }

  @Get('status/:order_id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Cek status pembayaran' })
  @ApiResponse({
    status: 200,
    description: 'Status pembayaran berhasil diambil',
  })
  async getPaymentStatus(
    @Param('order_id') orderId: string,
    @CurrentUser('sub') userId: string,
  ) {
    const result = await this.paymentsService.getPaymentStatus(orderId, userId);

    const response: ResponseDto<any> = {
      Data: result,
      Message: {
        code: 200,
        message: 'Status pembayaran berhasil diambil',
      },
    };

    return response;
  }
}
