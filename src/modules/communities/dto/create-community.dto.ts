import {
  IsString,
  IsOptional,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCommunityDto {
  @ApiProperty({ example: 'Indo Runners', description: 'Nama komunitas' })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  name: string;

  @ApiProperty({
    example: 'Komunitas pelari Indonesia',
    description: 'Deskripsi komunitas',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: 'https://indorunners.com',
    description: 'URL website',
    required: false,
  })
  @IsOptional()
  @IsUrl()
  website_url?: string;

  @ApiProperty({
    example: 'https://instagram.com/indorunners',
    description: 'URL Instagram',
    required: false,
  })
  @IsOptional()
  @IsUrl()
  instagram_url?: string;
}
