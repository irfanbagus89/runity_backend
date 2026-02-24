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
import { CommunitiesService } from './communities.service';
import { CreateCommunityDto } from './dto/create-community.dto';
import { UpdateCommunityDto } from './dto/update-community.dto';
import {
  QueryCommunitiesDto,
  VerificationStatus,
} from './dto/query-communities.dto';
import { JwtAuthGuard, CommunityAdminGuard } from '../../common/guards';
import { CurrentUser } from '../../common/decorators';
import { ResponseDto } from '../../common';

@ApiTags('communities')
@Controller('communities')
export class CommunitiesController {
  constructor(private communitiesService: CommunitiesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Buat komunitas baru' })
  @ApiResponse({
    status: 201,
    description: 'Komunitas berhasil dibuat',
  })
  async create(
    @CurrentUser('sub') userId: string,
    @Body() createCommunityDto: CreateCommunityDto,
  ) {
    const community = await this.communitiesService.create(
      userId,
      createCommunityDto,
    );

    const response: ResponseDto<any> = {
      Data: community,
      Message: {
        code: 201,
        message: 'Komunitas berhasil dibuat',
      },
    };

    return response;
  }

  @Get()
  @ApiOperation({ summary: 'Get daftar komunitas' })
  @ApiResponse({
    status: 200,
    description: 'Daftar komunitas berhasil diambil',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: VerificationStatus,
    description: 'Filter by verification status',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by name',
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
    @Query() query: QueryCommunitiesDto,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit?: number,
  ) {
    const result = await this.communitiesService.findAll(query, page, limit);

    const response: ResponseDto<any> = {
      Data: result,
      Message: {
        code: 200,
        message: 'Daftar komunitas berhasil diambil',
      },
    };

    return response;
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get detail komunitas' })
  @ApiResponse({
    status: 200,
    description: 'Detail komunitas berhasil diambil',
  })
  async findBySlug(@Param('slug') slug: string) {
    const community = await this.communitiesService.findBySlug(slug);

    const response: ResponseDto<any> = {
      Data: community,
      Message: {
        code: 200,
        message: 'Detail komunitas berhasil diambil',
      },
    };

    return response;
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, CommunityAdminGuard)
  @ApiOperation({ summary: 'Update data komunitas' })
  @ApiResponse({
    status: 200,
    description: 'Komunitas berhasil diperbarui',
  })
  async update(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Body() updateCommunityDto: UpdateCommunityDto,
  ) {
    const community = await this.communitiesService.update(
      id,
      userId,
      updateCommunityDto,
    );

    const response: ResponseDto<any> = {
      Data: community,
      Message: {
        code: 200,
        message: 'Komunitas berhasil diperbarui',
      },
    };

    return response;
  }

  @Post(':id/join')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Bergabung dengan komunitas' })
  @ApiResponse({
    status: 200,
    description: 'Berhasil bergabung dengan komunitas',
  })
  async join(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    await this.communitiesService.join(userId, id);

    const response: ResponseDto<null> = {
      Data: null,
      Message: {
        code: 200,
        message: 'Berhasil bergabung dengan komunitas',
      },
    };

    return response;
  }

  @Post(':id/leave')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Keluar dari komunitas' })
  @ApiResponse({
    status: 200,
    description: 'Berhasil keluar dari komunitas',
  })
  async leave(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    await this.communitiesService.leave(userId, id);

    const response: ResponseDto<null> = {
      Data: null,
      Message: {
        code: 200,
        message: 'Berhasil keluar dari komunitas',
      },
    };

    return response;
  }
}
