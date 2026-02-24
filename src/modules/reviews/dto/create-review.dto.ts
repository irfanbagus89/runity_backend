import { IsString, IsNumber, IsOptional, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateReviewDto {
  @ApiProperty({
    example: '770e8400-e29b-41d4-a716-446655440001',
    description: 'ID event',
  })
  @IsString()
  event_id: string;

  @ApiProperty({ example: 5, description: 'Rating (1-5)' })
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  @Max(5)
  rating: number;

  @ApiProperty({
    example: 'Event yang sangat seru dan terorganisir dengan baik!',
    description: 'Komentar review',
    required: false,
  })
  @IsOptional()
  @IsString()
  comment?: string;
}
