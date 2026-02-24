import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { QueryEventsDto, EventStatus } from './dto/query-events.dto';
import { JwtAuthGuard, CommunityAdminGuard } from '../../common/guards';
import { CurrentUser } from '../../common/decorators';
import { ResponseDto } from '../../common';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private eventsService: EventsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Buat event baru' })
  @ApiResponse({
    status: 201,
    description: 'Event berhasil dibuat',
  })
  async create(
    @CurrentUser('sub') userId: string,
    @Body() createEventDto: CreateEventDto,
  ) {
    const event = await this.eventsService.create(userId, createEventDto);

    const response: ResponseDto<any> = {
      Data: event,
      Message: {
        code: 201,
        message: 'Event berhasil dibuat',
      },
    };

    return response;
  }

  @Get()
  @ApiOperation({ summary: 'Get daftar event' })
  @ApiResponse({
    status: 200,
    description: 'Daftar event berhasil diambil',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: EventStatus,
    description: 'Filter by status',
  })
  @ApiQuery({
    name: 'community_id',
    required: false,
    description: 'Filter by community ID',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by title',
  })
  @ApiQuery({
    name: 'upcoming',
    required: false,
    description: 'Show only upcoming events',
  })
  @ApiQuery({
    name: 'featured',
    required: false,
    description: 'Show only featured events',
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
  async findAll(
    @Query() query: QueryEventsDto,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit?: number,
  ) {
    const result = await this.eventsService.findAll(query, page, limit);

    const response: ResponseDto<any> = {
      Data: result,
      Message: {
        code: 200,
        message: 'Daftar event berhasil diambil',
      },
    };

    return response;
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get detail event' })
  @ApiResponse({
    status: 200,
    description: 'Detail event berhasil diambil',
  })
  async findBySlug(@Param('slug') slug: string) {
    const event = await this.eventsService.findBySlug(slug);

    const response: ResponseDto<any> = {
      Data: event,
      Message: {
        code: 200,
        message: 'Detail event berhasil diambil',
      },
    };

    return response;
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, CommunityAdminGuard)
  @ApiOperation({ summary: 'Update data event' })
  @ApiResponse({
    status: 200,
    description: 'Event berhasil diperbarui',
  })
  async update(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Body() updateEventDto: UpdateEventDto,
  ) {
    const event = await this.eventsService.update(id, userId, updateEventDto);

    const response: ResponseDto<any> = {
      Data: event,
      Message: {
        code: 200,
        message: 'Event berhasil diperbarui',
      },
    };

    return response;
  }

  @Get(':id/participants')
  @UseGuards(JwtAuthGuard, CommunityAdminGuard)
  @ApiOperation({ summary: 'Get daftar peserta event' })
  @ApiResponse({
    status: 200,
    description: 'Daftar peserta berhasil diambil',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by ticket status',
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
  async getParticipants(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Query('status') status?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit?: number,
  ) {
    const result = await this.eventsService.getParticipants(
      id,
      userId,
      status,
      page,
      limit,
    );

    const response: ResponseDto<any> = {
      Data: result,
      Message: {
        code: 200,
        message: 'Daftar peserta berhasil diambil',
      },
    };

    return response;
  }
}
