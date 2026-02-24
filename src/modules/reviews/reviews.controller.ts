import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { JwtAuthGuard } from '../../common/guards';
import { CurrentUser } from '../../common/decorators';
import { ResponseDto } from '../../common';

@ApiTags('reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private reviewsService: ReviewsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Buat review event' })
  @ApiResponse({
    status: 201,
    description: 'Review berhasil dibuat',
  })
  async create(
    @CurrentUser('sub') userId: string,
    @Body() createReviewDto: CreateReviewDto,
  ) {
    const review = await this.reviewsService.create(userId, createReviewDto);

    const response: ResponseDto<any> = {
      Data: review,
      Message: {
        code: 201,
        message: 'Review berhasil dibuat',
      },
    };

    return response;
  }

  @Get('event/:event_id')
  @ApiOperation({ summary: 'Get review event' })
  @ApiResponse({
    status: 200,
    description: 'Review event berhasil diambil',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Items per page (default: 10)',
  })
  async getEventReviews(
    @Param('event_id') eventId: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit?: number,
  ) {
    const result = await this.reviewsService.getEventReviews(
      eventId,
      page,
      limit,
    );

    const response: ResponseDto<any> = {
      Data: result,
      Message: {
        code: 200,
        message: 'Review event berhasil diambil',
      },
    };

    return response;
  }
}
