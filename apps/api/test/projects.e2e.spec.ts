import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { GlobalExceptionFilter } from '../src/common/filters/http-exception.filter.js';
import { AuthGuard, BETTER_AUTH_TOKEN } from '../src/modules/auth/auth.guard.js';
import { ProjectsController } from '../src/modules/projects/projects.controller.js';
import { ProjectsService } from '../src/modules/projects/projects.service.js';

describe('ProjectsController (Security & Validation)', () => {
  const mockAuth = {
    api: {
      getSession: vi.fn(),
    },
  };

  const mockProjectsService = {
    list: vi.fn(),
    create: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    softDelete: vi.fn(),
    restore: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  async function createTestApp() {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProjectsController],
      providers: [
        AuthGuard,
        { provide: BETTER_AUTH_TOKEN, useValue: mockAuth },
        { provide: ProjectsService, useValue: mockProjectsService },
      ],
    }).compile();

    const app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
    return app;
  }

  it('rejects unauthenticated requests with 401', async () => {
    mockAuth.api.getSession.mockResolvedValue(null);
    const app = await createTestApp();

    const res = await request(app.getHttpServer()).get('/projects');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');

    await app.close();
  });

  it('rejects invalid project payloads with 400 VALIDATION_ERROR', async () => {
    mockAuth.api.getSession.mockResolvedValue({
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'writer@scriptflow.in',
        name: 'Arjun',
        emailVerified: true,
      },
    });
    const app = await createTestApp();

    const res = await request(app.getHttpServer())
      .post('/projects')
      .send({ title: '' });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(mockProjectsService.create).not.toHaveBeenCalled();

    await app.close();
  });

  it('returns 404 when User A requests User B project', async () => {
    mockAuth.api.getSession.mockResolvedValue({
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'usera@scriptflow.in',
        name: 'User A',
        emailVerified: true,
      },
    });
    mockProjectsService.findOne.mockRejectedValue(
      new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      }),
    );

    const app = await createTestApp();
    const res = await request(app.getHttpServer()).get(
      '/projects/22222222-2222-4222-8222-222222222222',
    );

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('PROJECT_NOT_FOUND');

    await app.close();
  });

  it('enforces Free plan project limit with 403 PLAN_LIMIT_REACHED', async () => {
    mockAuth.api.getSession.mockResolvedValue({
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'usera@scriptflow.in',
        name: 'User A',
        emailVerified: true,
      },
    });
    mockProjectsService.create.mockRejectedValue(
      new ForbiddenException({
        code: 'PLAN_LIMIT_REACHED',
        message: 'Free plan allows up to 2 active projects.',
      }),
    );

    const app = await createTestApp();
    const res = await request(app.getHttpServer())
      .post('/projects')
      .send({ title: 'Third Script', projectType: 'feature_film', language: 'ml' });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('PLAN_LIMIT_REACHED');

    await app.close();
  });
});
