import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module.js';
import { resolveCorsOrigin } from './config/env.validation.js';

async function bootstrap() {
  const logger = new Logger('SeedhaPropertiesBackend');
  const app = await NestFactory.create(AppModule);

  // Increase body size limit to 50MB to support property photo uploads, preserving rawBody for Razorpay webhooks
  app.use(
    json({
      limit: '50mb',
      verify: (req: any, _res: any, buf: Buffer) => {
        req.rawBody = buf.toString('utf8');
      },
    }),
  );
  app.use(urlencoded({ extended: true, limit: '50mb' }));

  const configuredCors = process.env.CORS_ORIGIN || '*';
  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, origin?: boolean | string) => void,
    ) => {
      const resolved = resolveCorsOrigin(origin, configuredCors);
      callback(null, resolved);
    },
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
      'x-user-id',
      'ngrok-skip-browser-warning',
      'bypass-tunnel-reminder',
      'Cross-Origin-Opener-Policy',
    ],
    credentials: true,
    optionsSuccessStatus: 200,
  });

  app.use((req: any, res: any, next: any) => {
    const resolved = resolveCorsOrigin(req.headers.origin, configuredCors);
    if (resolved) {
      res.setHeader(
        'Access-Control-Allow-Origin',
        typeof resolved === 'string' ? resolved : req.headers.origin || '*',
      );
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Origin, X-Requested-With, Content-Type, Accept, Authorization, x-user-id, ngrok-skip-browser-warning, bypass-tunnel-reminder',
    );
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Seedha Properties API')
    .setDescription(
      'Enterprise Real-Estate Platform API powering Seedha Properties User Flows (Section 1) and Admin Queues (Section 2)',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 4000;
  await app.listen(port, '0.0.0.0');
  logger.log(`🚀 Seedha Properties API running at: http://0.0.0.0:${port}/`);
  logger.log(`📖 Swagger API Documentation available at: http://localhost:${port}/api/docs`);
}

bootstrap();
