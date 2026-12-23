import 'dotenv/config';
import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { toNodeHandler } from 'better-auth/node';
import express from 'express';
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

  // Mount Better Auth before express.json() so it handles raw request streams cleanly
  expressApp.all('/api/v1/auth/*', toNodeHandler(auth));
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
