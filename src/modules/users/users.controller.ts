import {
  Controller,
  Get,
  Patch,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from '../../common/guards';
import { CurrentUser } from '../../common/decorators';
import { ResponseDto } from '../../common';

@ApiTags('users')
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Get profil user yang sedang login' })
  @ApiResponse({
    status: 200,
    description: 'Profil berhasil diambil',
  })
  async getProfile(@CurrentUser('sub') userId: string) {
    const user = await this.usersService.getProfile(userId);

    const response: ResponseDto<any> = {
      Data: user,
      Message: {
        code: 200,
        message: 'Profil berhasil diambil',
      },
    };

    return response;
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Update profil user' })
  @ApiResponse({
    status: 200,
    description: 'Profil berhasil diperbarui',
  })
  async updateProfile(
    @CurrentUser('sub') userId: string,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    const user = await this.usersService.updateProfile(
      userId,
      updateProfileDto,
    );

    const response: ResponseDto<any> = {
      Data: user,
      Message: {
        code: 200,
        message: 'Profil berhasil diperbarui',
      },
    };

    return response;
  }

  @Get('my-tickets')
  @ApiOperation({ summary: 'Get daftar tiket user' })
  @ApiResponse({
    status: 200,
    description: 'Tiket berhasil diambil',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by status (ACTIVE, USED, REFUNDED, CANCELLED)',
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
  async getUserTickets(
    @CurrentUser('sub') userId: string,
    @Query('status') status?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit?: number,
  ) {
    const result = await this.usersService.getUserTickets(
      userId,
      status,
      page,
      limit,
    );

    const response: ResponseDto<any> = {
      Data: result,
      Message: {
        code: 200,
        message: 'Tiket berhasil diambil',
      },
    };

    return response;
  }

  @Get('communities')
  @ApiOperation({ summary: 'Get daftar komunitas yang diikuti user' })
  @ApiResponse({
    status: 200,
    description: 'Komunitas berhasil diambil',
  })
  async getUserCommunities(@CurrentUser('sub') userId: string) {
    const communities = await this.usersService.getUserCommunities(userId);

    const response: ResponseDto<any> = {
      Data: communities,
      Message: {
        code: 200,
        message: 'Komunitas berhasil diambil',
      },
    };

    return response;
  }
}
