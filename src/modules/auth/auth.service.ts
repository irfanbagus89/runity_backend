import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  Inject,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { hashPassword, verifyPassword } from '../../common/utils';
import { JwtPayload, JwtPayloadCreate } from '../../common/decorators';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import type { StringValue } from 'ms';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    @Inject('DATABASE_POOL') private dbPool: Pool,
  ) {}

  async register(registerDto: RegisterDto) {
    const client = await this.dbPool.connect();

    try {
      // Check if email already exists
      const emailCheckResult = await client.query(
        'SELECT id FROM users WHERE email = $1',
        [registerDto.email],
      );

      if (emailCheckResult.rows.length > 0) {
        throw new ConflictException('Email sudah terdaftar');
      }

      // Hash password
      const hashedPassword = await hashPassword(registerDto.password);

      // Insert new user
      const insertResult = await client.query<{
        id: string;
        email: string;
        name: string;
        role: string;
        is_active: boolean;
        created_at: Date;
      }>(
        `INSERT INTO users (email, password, name, phone, role, is_active) 
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, email, name, role, is_active, created_at, updated_at`,
        [
          registerDto.email,
          hashedPassword,
          registerDto.name,
          registerDto.phone || null,
          'USER',
          true,
        ],
      );

      const userId = insertResult.rows[0].id;

      // Generate tokens
      const accessToken = this.generateAccessToken(userId, registerDto.email);
      const refreshToken = this.generateRefreshToken(userId);

      return {
        user: {
          email: registerDto.email,
          name: registerDto.name,
          is_active: true,
          created_at: insertResult.rows[0].created_at,
        },
        accessToken,
        refreshToken,
      };
    } finally {
      client.release();
    }
  }

  async login(loginDto: LoginDto) {
    const client = await this.dbPool.connect();

    try {
      // Find user by email
      const userResult = await client.query<{
        id: string;
        email: string;
        password: string;
        name: string;
        role: string;
        is_active: boolean;
        created_at: Date;
      }>(
        'SELECT id, email, password, name, role, is_active FROM users WHERE email = $1',
        [loginDto.email],
      );

      if (userResult.rows.length === 0) {
        throw new UnauthorizedException('Email atau password salah');
      }

      const user = userResult.rows[0];

      // Verify password
      const isPasswordValid = await verifyPassword(
        loginDto.password,
        user.password,
      );

      if (!isPasswordValid) {
        throw new UnauthorizedException('Email atau password salah');
      }

      // Check if user is active
      if (!user.is_active) {
        throw new UnauthorizedException('Akun tidak aktif');
      }

      // Generate tokens
      const accessToken = this.generateAccessToken(user.id, user.email);
      const refreshToken = this.generateRefreshToken(user.id);

      return {
        user: {
          email: user.email,
          name: user.name,
          is_active: user.is_active,
          created_at: user.created_at,
        },
        accessToken,
        refreshToken,
      };
    } finally {
      client.release();
    }
  }

  async refreshToken(refreshTokenDto: RefreshTokenDto) {
    const client = await this.dbPool.connect();

    try {
      // Verify refresh token
      const payload: JwtPayload = this.jwtService.verify(
        refreshTokenDto.refreshToken,
      );
      const userId: string = payload.sub;

      // Generate new tokens
      const accessToken = this.generateAccessToken(userId, payload.email);
      const newRefreshToken = this.generateRefreshToken(userId);

      return {
        accessToken,
        refreshToken: newRefreshToken,
      };
    } catch {
      throw new UnauthorizedException('Refresh token tidak valid');
    } finally {
      client.release();
    }
  }

  logout() {
    // In a real implementation, you would invalidate the refresh token
    // For now, we just return success
    return { message: 'Logout berhasil' };
  }

  private generateAccessToken(userId: string, email: string): string {
    const payload: JwtPayloadCreate = {
      sub: userId,
      email,
      role: 'USER',
    };

    return this.jwtService.sign(payload);
  }

  private generateRefreshToken(userId: string): string {
    const payload: Omit<JwtPayloadCreate, 'email' | 'role'> = {
      sub: userId,
    };

    // Gunakan expiresIn yang berbeda untuk refresh token (7 hari)
    return this.jwtService.sign(payload, {
      expiresIn: '7d' as StringValue,
    });
  }
}
