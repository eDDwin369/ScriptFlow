import 'dotenv/config';
import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { toNodeHandler } from 'better-auth/node';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter.js';
import { validateEnv } from './config/env.js';
import { BETTER_AUTH_TOKEN } from './modules/auth/auth.guard.js';
import type { BetterAuthInstance } from './modules/auth/auth.instance.js';

async function bootstrap() {
  const env = validateEnv();
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
  });

  app.enableCors({
    origin: env.WEB_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  const auth = app.get<BetterAuthInstance>(BETTER_AUTH_TOKEN);
  const expressApp = app.getHttpAdapter().getInstance();

  expressApp.set('trust proxy', 1);
  expressApp.disable('x-powered-by');
  expressApp.use(
    helmet({
      contentSecurityPolicy: false,
    }),
  );

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      statusCode: 429,
      code: 'RATE_LIMITED',
      message: 'Too many authentication requests. Please try again later.',
    },
  });

  const exportLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      statusCode: 429,
      code: 'RATE_LIMITED',
      message: 'Too many PDF export requests. Please wait a few minutes.',
    },
  });

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Mount Better Auth before express.json() so it handles raw request streams cleanly
  expressApp.use('/api/v1/auth', authLimiter);
  expressApp.all('/api/v1/auth/*', toNodeHandler(auth));
  expressApp.use('/api/v1/scripts/:id/export/pdf', exportLimiter);
  expressApp.use('/api/v1', apiLimiter);
  expressApp.use(
    express.json({
      limit: '5mb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
      },
    }),
  );
  expressApp.use(express.urlencoded({ extended: true }));

  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new GlobalExceptionFilter());

  if (env.NODE_ENV !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('ScriptFlow API')
      .setDescription('Malayalam-first screenwriting SaaS REST API')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  await app.listen(env.API_PORT);
  logger.log(`ScriptFlow API listening on http://localhost:${env.API_PORT}/api/v1`);
}

bootstrap().catch((err) => {
  console.error('Failed to start ScriptFlow API:', err);
  process.exit(1);
});
