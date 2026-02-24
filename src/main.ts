import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters';
import { TransformInterceptor } from './common/interceptors';
import { LoggingMiddleware } from './common/middlewares';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS
  app.enableCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  });

  // Cookie parser
  app.use(cookieParser());

  // Global prefix
  app.setGlobalPrefix(process.env.API_PREFIX || '');
  console.log(process.env.JWT_ACCESS_TOKEN_EXPIRATION);
  // Global pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Global filters
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global interceptors
  app.useGlobalInterceptors(new TransformInterceptor());

  // Global middleware (logging)
  const loggingMiddleware = new LoggingMiddleware();
  app.use((req: any, res: any, next: any) =>
    loggingMiddleware.use(req, res, next),
  );

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Runity API')
    .setDescription('Platform Komunitas Running & Ticketing Event')
    .setVersion('1.0')
    .addTag('auth', 'Authentication endpoints')
    .addTag('users', 'User management')
    .addTag('communities', 'Community management')
    .addTag('events', 'Event management')
    .addTag('tickets', 'Ticket management')
    .addTag('payments', 'Payment processing')
    .addTag('transactions', 'Transaction history')
    .addTag('reviews', 'Event reviews')
    .addTag('admin', 'Admin endpoints')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // Start server
  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}`);
  console.log(`Swagger documentation: http://localhost:${port}/api/docs`);
}

bootstrap();
