import { ConfigService } from '@nestjs/config';

export const jwtConfig = {
  secret: process.env.JWT_SECRET || 'default-secret-key-change-in-production',
  accessTokenExpiration: process.env.JWT_ACCESS_TOKEN_EXPIRATION || '15m',
  refreshTokenExpiration: process.env.JWT_REFRESH_TOKEN_EXPIRATION || '7d',
};

export const getJwtConfig = (configService: ConfigService) => ({
  secret: configService.get<string>(
    'JWT_SECRET',
    'default-secret-key-change-in-production',
  ),
  accessTokenExpiration: configService.get<string>(
    'JWT_ACCESS_TOKEN_EXPIRATION',
    '15m',
  ),
  refreshTokenExpiration: configService.get<string>(
    'JWT_REFRESH_TOKEN_EXPIRATION',
    '7d',
  ),
});
