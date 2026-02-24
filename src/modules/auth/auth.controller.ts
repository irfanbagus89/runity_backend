import {
  Controller,
  Post,
  Body,
  Res,
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { Public } from 'src/common';
import { ResponseDto } from 'src/common';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register user baru' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'User berhasil didaftarkan',
  })
  async register(@Body() registerDto: RegisterDto, @Res() res: Response) {
    const result = await this.authService.register(registerDto);

    const response: ResponseDto<any> = {
      Data: {
        user: result.user,
      },
      Message: {
        code: HttpStatus.CREATED,
        message: 'User berhasil didaftarkan',
      },
    };

    // Set access token in cookie
    return res
      .status(HttpStatus.CREATED)
      .cookie('accessToken', result.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 15 * 60 * 1000, // 15 minutes
      })
      .json(response);
  }

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Login user' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Login berhasil',
  })
  async login(@Body() loginDto: LoginDto, @Res() res: Response) {
    const result = await this.authService.login(loginDto);

    const response: ResponseDto<any> = {
      Data: {
        user: result.user,
      },
      Message: {
        code: HttpStatus.OK,
        message: 'Login berhasil',
      },
    };

    // Set access token in cookie
    return res
      .status(HttpStatus.OK)
      .cookie('accessToken', result.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      })
      .json(response);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Token berhasil di-refresh',
  })
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Res() res: Response,
  ) {
    const result = await this.authService.refreshToken(refreshTokenDto);

    const response: ResponseDto<null> = {
      Data: null,
      Message: {
        code: HttpStatus.OK,
        message: 'Token berhasil di-refresh',
      },
    };

    // Set new access token in cookie
    return res
      .status(HttpStatus.OK)
      .cookie('accessToken', result.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      })
      .json(response);
  }

  @Post('logout')
  @ApiOperation({ summary: 'Logout user' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Logout berhasil',
  })
  @UseGuards()
  logout(@Res() res: Response) {
    this.authService.logout();

    const response: ResponseDto<null> = {
      Data: null,
      Message: {
        code: HttpStatus.OK,
        message: 'Logout berhasil',
      },
    };

    // Clear access token cookie
    return res.status(HttpStatus.OK).clearCookie('accessToken').json(response);
  }
}
