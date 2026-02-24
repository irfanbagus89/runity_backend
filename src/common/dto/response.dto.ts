import { ApiProperty } from '@nestjs/swagger';

export class MessageDto {
  @ApiProperty({ example: 200, description: 'HTTP status code' })
  code: number;

  @ApiProperty({ example: 'Success message', description: 'Response message' })
  message: string;
}

export class ResponseDto<T = any> {
  @ApiProperty({ description: 'Response data' })
  Data: T;

  @ApiProperty({ type: MessageDto })
  Message: MessageDto;
}

export class PaginationDto {
  @ApiProperty({ example: 1, description: 'Current page' })
  page: number;

  @ApiProperty({ example: 10, description: 'Items per page' })
  limit: number;

  @ApiProperty({ example: 100, description: 'Total items' })
  total: number;

  @ApiProperty({ example: 10, description: 'Total pages' })
  totalPages: number;
}

export class PaginatedResponseDto<T = any> {
  @ApiProperty({ description: 'Response data' })
  Data: {
    items?: T[];
    [key: string]: any;
  };

  @ApiProperty({ type: MessageDto })
  Message: MessageDto;
}
