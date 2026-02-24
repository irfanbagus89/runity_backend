import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from '../../../common/decorators';

interface RequestWithCookies {
  cookies?: { accessToken?: string };
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private configService: ConfigService) {
    super({
      jwtFromRequest: (request: RequestWithCookies) => {
        const token = request.cookies?.accessToken;
        if (!token) {
          throw new UnauthorizedException('Token tidak ditemukan');
        }
        return token;
      },
      ignoreExpiration: false,
      secretOrKeyProvider: () =>
        configService.get<string>('JWT_SECRET') || 'default-secret-key',
    });
  }

  validate(payload: JwtPayload): JwtPayload {
    return payload;
  }
}
