import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { TicketsService } from './tickets.service';
import { ValidateTicketDto } from './dto/validate-ticket.dto';
import { JwtAuthGuard, CommunityAdminGuard } from '../../common/guards';
import { CurrentUser } from '../../common/decorators';
import { ResponseDto } from '../../common';

@ApiTags('tickets')
@Controller('tickets')
export class TicketsController {
  constructor(private ticketsService: TicketsService) {}

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get detail tiket' })
  @ApiResponse({
    status: 200,
    description: 'Detail tiket berhasil diambil',
  })
  async getTicketDetail(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
  ) {
    const ticket = await this.ticketsService.getTicketDetail(id, userId);

    const response: ResponseDto<any> = {
      Data: ticket,
      Message: {
        code: 200,
        message: 'Detail tiket berhasil diambil',
      },
    };

    return response;
  }

  @Post('validate')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Validasi tiket' })
  @ApiResponse({
    status: 200,
    description: 'Tiket berhasil divalidasi',
  })
  async validateTicket(@Body() validateTicketDto: ValidateTicketDto) {
    const result = await this.ticketsService.validateTicket(
      validateTicketDto.ticket_number,
    );

    const response: ResponseDto<any> = {
      Data: result,
      Message: {
        code: 200,
        message: 'Tiket berhasil divalidasi',
      },
    };

    return response;
  }

  @Post(':id/check-in')
  @UseGuards(JwtAuthGuard, CommunityAdminGuard)
  @ApiOperation({ summary: 'Check-in tiket' })
  @ApiResponse({
    status: 200,
    description: 'Check-in berhasil',
  })
  async checkIn(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Body() validateTicketDto: ValidateTicketDto,
  ) {
    const result = await this.ticketsService.checkIn(
      validateTicketDto.ticket_number,
      userId,
      id,
    );

    const response: ResponseDto<any> = {
      Data: result,
      Message: {
        code: 200,
        message: 'Check-in berhasil',
      },
    };

    return response;
  }
}
