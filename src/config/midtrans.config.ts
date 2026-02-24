import { ConfigService } from '@nestjs/config';

const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';

export const midtransConfig = {
  isProduction,
  serverKey: process.env.MIDTRANS_SERVER_KEY || '',
  clientKey: process.env.MIDTRANS_CLIENT_KEY || '',
  midtransBaseUrl: isProduction
    ? 'https://app.midtrans.com'
    : 'https://app.sandbox.midtrans.com',
  apiBaseUrl: isProduction
    ? 'https://api.midtrans.com'
    : 'https://api.sandbox.midtrans.com',
};

export const getMidtransConfig = (configService: ConfigService) => {
  const prod = configService.get<string>('MIDTRANS_IS_PRODUCTION') === 'true';
  return {
    isProduction: prod,
    serverKey: configService.get<string>('MIDTRANS_SERVER_KEY', ''),
    clientKey: configService.get<string>('MIDTRANS_CLIENT_KEY', ''),
    midtransBaseUrl: prod
      ? 'https://app.midtrans.com'
      : 'https://app.sandbox.midtrans.com',
    apiBaseUrl: prod
      ? 'https://api.midtrans.com'
      : 'https://api.sandbox.midtrans.com',
  };
};
