import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SuspendUserDto {
  @ApiProperty({
    example: 'Pelanggaran kebijakan komunitas',
    description: 'Alasan penangguhan',
  })
  @IsString()
  reason: string;
}
