import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import crypto from 'node:crypto';
import request from 'supertest';
import { GlobalExceptionFilter } from '../src/common/filters/http-exception.filter.js';
import { AuthGuard, BETTER_AUTH_TOKEN } from '../src/modules/auth/auth.guard.js';
import { ExportsController } from '../src/modules/exports/exports.controller.js';
import { ExportsService } from '../src/modules/exports/exports.service.js';
import { SubscriptionsController } from '../src/modules/subscriptions/subscriptions.controller.js';
import { SubscriptionsService } from '../src/modules/subscriptions/subscriptions.service.js';
import { EntitlementService } from '../src/modules/subscriptions/entitlement.service.js';
import { DatabaseService } from '../src/database/database.module.js';
import { VersionsController } from '../src/modules/versions/versions.controller.js';
import { VersionsService } from '../src/modules/versions/versions.service.js';

describe('Security, Versions, Exports & Razorpay Webhooks', () => {
  const mockAuth = {
    api: {
      getSession: vi.fn(),
    },
  };

  const mockVersionsService = {
    listByScript: vi.fn(),
    createSnapshot: vi.fn(),
    findOne: vi.fn(),
    restore: vi.fn(),
  };

  const mockExportsService = {
    listByScript: vi.fn(),
    exportPdf: vi.fn(),
    findOne: vi.fn(),
    getDownloadUrl: vi.fn(),
  };

  const mockDb = {
    db: {
      insert: vi.fn().mockReturnValue({
        values: vi.fn().mockReturnValue({
          onConflictDoUpdate: vi.fn().mockResolvedValue(undefined),
        }),
      }),
      update: vi.fn().mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue(undefined),
        }),
      }),
    },
  };

  const mockEntitlement = {
    getUserLimits: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.RAZORPAY_WEBHOOK_SECRET = 'test-webhook-secret-12345';
  });

  async function createTestApp() {
    const moduleRef = await Test.createTestingModule({
      controllers: [
        VersionsController,
        ExportsController,
        SubscriptionsController,
      ],
      providers: [
        AuthGuard,
        SubscriptionsService,
        { provide: BETTER_AUTH_TOKEN, useValue: mockAuth },
        { provide: VersionsService, useValue: mockVersionsService },
        { provide: ExportsService, useValue: mockExportsService },
        { provide: DatabaseService, useValue: mockDb },
        { provide: EntitlementService, useValue: mockEntitlement },
      ],
    }).compile();

    const app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
    return app;
  }

  it('rejects unauthenticated version & export requests with 401', async () => {
    mockAuth.api.getSession.mockResolvedValue(null);
    const app = await createTestApp();

    const vRes = await request(app.getHttpServer()).get(
      '/scripts/11111111-1111-4111-8111-111111111111/versions',
    );
    expect(vRes.status).toBe(401);

    const eRes = await request(app.getHttpServer()).post(
      '/scripts/11111111-1111-4111-8111-111111111111/export/pdf',
    );
    expect(eRes.status).toBe(401);

    await app.close();
  });

  it('blocks User A from restoring User B version snapshot (404)', async () => {
    mockAuth.api.getSession.mockResolvedValue({
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'usera@scriptflow.in',
        name: 'User A',
        emailVerified: true,
      },
    });
    mockVersionsService.restore.mockRejectedValue(
      new NotFoundException({
        code: 'VERSION_NOT_FOUND',
        message: 'Version snapshot not found.',
      }),
    );

    const app = await createTestApp();
    const res = await request(app.getHttpServer()).post(
      '/versions/22222222-2222-4222-8222-222222222222/restore',
    );
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('VERSION_NOT_FOUND');

    await app.close();
  });

  it('rejects Razorpay webhooks with invalid HMAC signature', async () => {
    const app = await createTestApp();
    const res = await request(app.getHttpServer())
      .post('/webhooks/razorpay')
      .set('x-razorpay-signature', 'invalid-sig')
      .send({ event: 'subscription.activated' });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_WEBHOOK_SIGNATURE');

    await app.close();
  });

  it('accepts Razorpay webhooks with valid HMAC SHA-256 signature', async () => {
    const app = await createTestApp();
    const payload = JSON.stringify({
      event: 'subscription.activated',
      payload: {
        subscription: {
          entity: {
            id: 'sub_test_123',
            notes: { userId: '11111111-1111-4111-8111-111111111111' },
          },
        },
      },
    });

    const sig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!)
      .update(payload)
      .digest('hex');

    const res = await request(app.getHttpServer())
      .post('/webhooks/razorpay')
      .set('x-razorpay-signature', sig)
      .set('Content-Type', 'application/json')
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.received).toBe(true);

    await app.close();
  });
});
