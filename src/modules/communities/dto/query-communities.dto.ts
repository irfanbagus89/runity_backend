import { IsOptional, IsString, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum VerificationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED',
}

export class QueryCommunitiesDto {
  @ApiProperty({
    enum: VerificationStatus,
    description: 'Filter by verification status',
    required: false,
  })
  @IsOptional()
  @IsEnum(VerificationStatus)
  status?: VerificationStatus;

  @ApiProperty({
    example: 'runners',
    description: 'Search by name',
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;
}
