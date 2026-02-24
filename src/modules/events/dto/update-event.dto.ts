import {
  IsString,
  IsOptional,
  IsNumber,
  IsDateString,
  IsUrl,
  MaxLength,
  MinLength,
  IsBoolean,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PartialType } from '@nestjs/swagger';
import { CreateEventDto } from './create-event.dto';
import { Type } from 'class-transformer';

export class UpdateEventDto extends PartialType(CreateEventDto) {
  @ApiProperty({
    example: 'Jakarta Marathon 2024 - Updated',
    description: 'Judul event',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title?: string;

  @ApiProperty({
    example: 'Marathon tahunan terbesar di Jakarta',
    description: 'Deskripsi event',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 250000, description: 'Harga tiket', required: false })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  price?: number;

  @ApiProperty({ example: 6000, description: 'Kuota peserta', required: false })
  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  quota?: number;

  @ApiProperty({
    example: '2024-03-15T06:00:00Z',
    description: 'Tanggal event',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  event_date?: string;

  @ApiProperty({
    example: 'GBK, Jakarta',
    description: 'Lokasi event',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  location?: string;

  @ApiProperty({
    example: '-6.218335,106.802216',
    description: 'Koordinat (lat,lng)',
    required: false,
  })
  @IsOptional()
  @IsString()
  location_coordinates?: string;

  @ApiProperty({
    example: 'https://cdn.runity.id/events/banner1.jpg',
    description: 'URL banner event',
    required: false,
  })
  @IsOptional()
  @IsUrl()
  banner_url?: string;

  @ApiProperty({
    example: true,
    description: 'Event featured',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  is_featured?: boolean;
}
