import { IsOptional, IsString, IsEnum, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum EventStatus {
  DRAFT = 'DRAFT',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  OPEN_REGISTRATION = 'OPEN_REGISTRATION',
  CLOSED_REGISTRATION = 'CLOSED_REGISTRATION',
  ONGOING = 'ONGOING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export class QueryEventsDto {
  @ApiProperty({
    enum: EventStatus,
    description: 'Filter by status',
    required: false,
  })
  @IsOptional()
  @IsEnum(EventStatus)
  status?: EventStatus;

  @ApiProperty({
    example: '880e8400-e29b-41d4-a716-446655440001',
    description: 'Filter by community ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  community_id?: string;

  @ApiProperty({
    example: 'marathon',
    description: 'Search by title',
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    example: true,
    description: 'Show only upcoming events',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  upcoming?: boolean;

  @ApiProperty({
    example: true,
    description: 'Show only featured events',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  featured?: boolean;
}
