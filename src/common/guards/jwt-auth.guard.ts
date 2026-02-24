import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { IS_PUBLIC_KEY } from '../decorators';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { jwtConfig } from '../../config/jwt.config';
import { JwtPayload } from '../decorators';

interface RequestWithUser extends Request {
  user?: JwtPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = this.extractTokenFromCookie(request);

    if (!token) {
      throw new UnauthorizedException('Token tidak ditemukan');
    }

    try {
      const payload = (await this.jwtService.verifyAsync<
        JwtPayload & Record<string, unknown>
      >(token, {
        secret:
          this.configService.get<string>('JWT_SECRET') || jwtConfig.secret,
      })) as JwtPayload;

      request.user = payload;
    } catch {
      throw new UnauthorizedException('Token tidak valid');
    }

    return true;
  }

  private extractTokenFromCookie(request: RequestWithUser): string | undefined {
    const cookies = request.cookies as { accessToken?: string } | undefined;
    return cookies?.accessToken;
  }
}
