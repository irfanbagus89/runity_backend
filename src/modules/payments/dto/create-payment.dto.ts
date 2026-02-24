import { IsString, IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreatePaymentDto {
  @ApiProperty({
    example: '770e8400-e29b-41d4-a716-446655440001',
    description: 'ID event',
  })
  @IsString()
  event_id: string;

  @ApiProperty({ example: 2, description: 'Jumlah tiket' })
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  quantity: number;
}
