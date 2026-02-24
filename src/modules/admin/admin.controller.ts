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
import { AdminService } from './admin.service';
import { SuspendUserDto } from './dto/suspend-user.dto';
import { JwtAuthGuard, SuperAdminGuard } from '../../common/guards';
import { ResponseDto } from '../../common';

@ApiTags('admin')
@Controller('admin')
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('dashboard')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  @ApiOperation({ summary: 'Get data dashboard superadmin' })
  @ApiResponse({
    status: 200,
    description: 'Data dashboard berhasil diambil',
  })
  async getDashboard() {
    const data = await this.adminService.getDashboard();

    const response: ResponseDto<any> = {
      Data: data,
      Message: {
        code: 200,
        message: 'Data dashboard berhasil diambil',
      },
    };

    return response;
  }

  @Get('communities/pending')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  @ApiOperation({ summary: 'Get daftar komunitas yang menunggu approval' })
  @ApiResponse({
    status: 200,
    description: 'Daftar komunitas pending berhasil diambil',
  })
  async getPendingCommunities() {
    const communities = await this.adminService.getPendingCommunities();

    const response: ResponseDto<any> = {
      Data: communities,
      Message: {
        code: 200,
        message: 'Daftar komunitas pending berhasil diambil',
      },
    };

    return response;
  }

  @Post('communities/:id/approve')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  @ApiOperation({ summary: 'Menyetujui komunitas' })
  @ApiResponse({
    status: 200,
    description: 'Komunitas berhasil disetujui',
  })
  async approveCommunity(@Param('id') id: string) {
    await this.adminService.approveCommunity(id);

    const response: ResponseDto<null> = {
      Data: null,
      Message: {
        code: 200,
        message: 'Komunitas berhasil disetujui',
      },
    };

    return response;
  }

  @Post('communities/:id/reject')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  @ApiOperation({ summary: 'Menolak komunitas' })
  @ApiResponse({
    status: 200,
    description: 'Komunitas berhasil ditolak',
  })
  async rejectCommunity(@Param('id') id: string) {
    await this.adminService.rejectCommunity(id);

    const response: ResponseDto<null> = {
      Data: null,
      Message: {
        code: 200,
        message: 'Komunitas berhasil ditolak',
      },
    };

    return response;
  }

  @Get('events/pending')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  @ApiOperation({ summary: 'Get daftar event yang menunggu approval' })
  @ApiResponse({
    status: 200,
    description: 'Daftar event pending berhasil diambil',
  })
  async getPendingEvents() {
    const events = await this.adminService.getPendingEvents();

    const response: ResponseDto<any> = {
      Data: events,
      Message: {
        code: 200,
        message: 'Daftar event pending berhasil diambil',
      },
    };

    return response;
  }

  @Post('events/:id/approve')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  @ApiOperation({ summary: 'Menyetujui event' })
  @ApiResponse({
    status: 200,
    description: 'Event berhasil disetujui',
  })
  async approveEvent(@Param('id') id: string) {
    await this.adminService.approveEvent(id);

    const response: ResponseDto<null> = {
      Data: null,
      Message: {
        code: 200,
        message: 'Event berhasil disetujui',
      },
    };

    return response;
  }

  @Get('transactions')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  @ApiOperation({ summary: 'Get semua transaksi' })
  @ApiResponse({
    status: 200,
    description: 'Daftar transaksi berhasil diambil',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by status',
  })
  @ApiQuery({
    name: 'date_from',
    required: false,
    description: 'Filter by date range start',
  })
  @ApiQuery({
    name: 'date_to',
    required: false,
    description: 'Filter by date range end',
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
  async getAllTransactions(
    @Query('status') status?: string,
    @Query('date_from') dateFrom?: string,
    @Query('date_to') dateTo?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit?: number,
  ) {
    const result = await this.adminService.getAllTransactions(
      status,
      dateFrom,
      dateTo,
      page,
      limit,
    );

    const response: ResponseDto<any> = {
      Data: result,
      Message: {
        code: 200,
        message: 'Daftar transaksi berhasil diambil',
      },
    };

    return response;
  }

  @Post('users/:id/suspend')
  @UseGuards(JwtAuthGuard, SuperAdminGuard)
  @ApiOperation({ summary: 'Menangguhkan akun user' })
  @ApiResponse({
    status: 200,
    description: 'User berhasil ditangguhkan',
  })
  async suspendUser(
    @Param('id') id: string,
    @Body() suspendUserDto: SuspendUserDto,
  ) {
    await this.adminService.suspendUser(id, suspendUserDto);

    const response: ResponseDto<null> = {
      Data: null,
      Message: {
        code: 200,
        message: 'User berhasil ditangguhkan',
      },
    };

    return response;
  }
}
