import {
  IsString,
  IsOptional,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PartialType } from '@nestjs/swagger';
import { CreateCommunityDto } from './create-community.dto';

export class UpdateCommunityDto extends PartialType(CreateCommunityDto) {
  @ApiProperty({
    example: 'Indo Runners Club',
    description: 'Nama komunitas',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  name?: string;

  @ApiProperty({
    example: 'Komunitas pelari Indonesia terbesar',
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

  @ApiProperty({
    example: 'https://cdn.runity.id/communities/logo1.jpg',
    description: 'URL logo',
    required: false,
  })
  @IsOptional()
  @IsUrl()
  logo_url?: string;

  @ApiProperty({
    example: 'https://cdn.runity.id/communities/banner1.jpg',
    description: 'URL banner',
    required: false,
  })
  @IsOptional()
  @IsUrl()
  banner_url?: string;
}
