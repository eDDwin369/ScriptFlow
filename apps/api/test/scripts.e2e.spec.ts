import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { GlobalExceptionFilter } from '../src/common/filters/http-exception.filter.js';
import { AuthGuard, BETTER_AUTH_TOKEN } from '../src/modules/auth/auth.guard.js';
import { ScriptsController } from '../src/modules/scripts/scripts.controller.js';
import { ScriptsService } from '../src/modules/scripts/scripts.service.js';

describe('ScriptsController (Concurrency & Security)', () => {
  const mockAuth = {
    api: {
      getSession: vi.fn(),
    },
  };

  const mockScriptsService = {
    findOne: vi.fn(),
    create: vi.fn(),
    updateMetadata: vi.fn(),
    saveContent: vi.fn(),
    getStatistics: vi.fn(),
    softDelete: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  async function createTestApp() {
    const moduleRef = await Test.createTestingModule({
      controllers: [ScriptsController],
      providers: [
        AuthGuard,
        { provide: BETTER_AUTH_TOKEN, useValue: mockAuth },
        { provide: ScriptsService, useValue: mockScriptsService },
      ],
    }).compile();

    const app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
    return app;
  }

  it('rejects unauthenticated script access with 401', async () => {
    mockAuth.api.getSession.mockResolvedValue(null);
    const app = await createTestApp();

    const res = await request(app.getHttpServer()).get(
      '/scripts/11111111-1111-4111-8111-111111111111',
    );
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');

    await app.close();
  });

  it('returns 409 REVISION_CONFLICT on stale expectedRevision', async () => {
    mockAuth.api.getSession.mockResolvedValue({
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'writer@scriptflow.in',
        name: 'Arjun',
        emailVerified: true,
      },
    });
    mockScriptsService.saveContent.mockRejectedValue(
      new ConflictException({
        code: 'REVISION_CONFLICT',
        message: 'The screenplay has been updated elsewhere.',
        details: { currentRevision: 5 },
      }),
    );

    const app = await createTestApp();
    const res = await request(app.getHttpServer())
      .put('/scripts/22222222-2222-4222-8222-222222222222/content')
      .send({
        expectedRevision: 4,
        content: {
          type: 'doc',
          content: [{ type: 'sceneHeading', content: [] }],
        },
      });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('REVISION_CONFLICT');

    await app.close();
  });

  it('returns 404 when accessing another user script', async () => {
    mockAuth.api.getSession.mockResolvedValue({
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'usera@scriptflow.in',
        name: 'User A',
        emailVerified: true,
      },
    });
    mockScriptsService.findOne.mockRejectedValue(
      new NotFoundException({
        code: 'SCRIPT_NOT_FOUND',
        message: 'Script not found.',
      }),
    );

    const app = await createTestApp();
    const res = await request(app.getHttpServer()).get(
      '/scripts/33333333-3333-4333-8333-333333333333',
    );

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('SCRIPT_NOT_FOUND');

    await app.close();
  });
});
