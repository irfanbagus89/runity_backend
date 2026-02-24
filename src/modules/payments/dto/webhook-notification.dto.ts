import { IsString, IsNumber, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class WebhookNotificationDto {
  @ApiProperty({ description: 'Order ID' })
  @IsString()
  order_id: string;

  @ApiProperty({ description: 'Transaction status' })
  @IsString()
  transaction_status: string;

  @ApiProperty({ description: 'Status code' })
  @IsString()
  status_code: string;

  @ApiProperty({ description: 'Gross amount' })
  @IsNumber()
  @Type(() => Number)
  gross_amount: number;

  @ApiProperty({ description: 'Signature key' })
  @IsString()
  signature_key: string;

  @ApiProperty({ description: 'Payment type', required: false })
  @IsOptional()
  @IsString()
  payment_type?: string;

  @ApiProperty({ description: 'Transaction ID', required: false })
  @IsOptional()
  @IsString()
  transaction_id?: string;

  @ApiProperty({ description: 'Transaction time', required: false })
  @IsOptional()
  @IsString()
  transaction_time?: string;
}
