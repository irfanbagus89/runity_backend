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
import { Type } from 'class-transformer';

export class CreateEventDto {
  @ApiProperty({
    example: '880e8400-e29b-41d4-a716-446655440001',
    description: 'ID komunitas penyelenggara',
  })
  @IsString()
  community_id: string;

  @ApiProperty({ example: 'Jakarta Marathon 2024', description: 'Judul event' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title: string;

  @ApiProperty({
    example: 'Marathon tahunan terbesar di Jakarta',
    description: 'Deskripsi event',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 250000, description: 'Harga tiket' })
  @IsNumber()
  @Type(() => Number)
  price: number;

  @ApiProperty({ example: 5000, description: 'Kuota peserta' })
  @IsNumber()
  @Type(() => Number)
  quota: number;

  @ApiProperty({
    example: '2024-03-15T06:00:00Z',
    description: 'Tanggal event',
  })
  @IsDateString()
  event_date: string;

  @ApiProperty({ example: 'GBK, Jakarta', description: 'Lokasi event' })
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  location: string;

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
    example: false,
    description: 'Event featured',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  is_featured?: boolean;
}
