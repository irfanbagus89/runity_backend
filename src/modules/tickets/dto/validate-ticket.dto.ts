import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ValidateTicketDto {
  @ApiProperty({ example: 'RUN-2024-001234', description: 'Nomor tiket' })
  @IsString()
  ticket_number: string;
}
