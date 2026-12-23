import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  and,
  desc,
  eq,
  isNotNull,
  isNull,
  projects,
  scripts,
  sql,
} from '@scriptflow/database';
import type {
  ProjectDetail,
  ProjectStatus,
  ProjectSummary,
  ProjectType,
  SupportedLanguage,
} from '@scriptflow/shared-types';
import type { CreateProjectInput, UpdateProjectInput } from '@scriptflow/validation';
import { DatabaseService } from '../../database/database.module.js';
import { UsersService } from '../users/users.service.js';

const MAX_FREE_ACTIVE_PROJECTS = 2;

@Injectable()
export class ProjectsService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(UsersService) private readonly usersService: UsersService,
  ) {}

  async list(userId: string, includeDeleted = false): Promise<ProjectSummary[]> {
    const rows = await this.database.db
      .select({
        id: projects.id,
        ownerId: projects.ownerId,
        title: projects.title,
        description: projects.description,
        projectType: projects.projectType,
        status: projects.status,
        createdAt: projects.createdAt,
        updatedAt: projects.updatedAt,
        deletedAt: projects.deletedAt,
        scriptCount: sql<number>`cast(count(${scripts.id}) as int)`,
      })
      .from(projects)
      .leftJoin(
        scripts,
        and(eq(scripts.projectId, projects.id), isNull(scripts.deletedAt)),
      )
      .where(
        and(
          eq(projects.ownerId, userId),
          includeDeleted ? isNotNull(projects.deletedAt) : isNull(projects.deletedAt),
        ),
      )
      .groupBy(projects.id)
      .orderBy(desc(projects.updatedAt));

    return rows.map((row) => ({
      id: row.id,
      ownerId: row.ownerId,
      title: row.title,
      description: row.description,
      projectType: row.projectType as ProjectType,
      status: row.status as ProjectStatus,
      scriptCount: Number(row.scriptCount ?? 0),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
    }));
  }

  async create(userId: string, input: CreateProjectInput): Promise<ProjectDetail> {
    await this.assertCanCreateActiveProject(userId);

    const created = await this.database.db.transaction(async (tx) => {
      const [project] = await tx
        .insert(projects)
        .values({
          ownerId: userId,
          title: input.title,
          description: input.description ?? null,
          projectType: input.projectType,
          status: 'active',
        })
        .returning();

      if (!project) {
        throw new Error('Failed to create project');
      }

      const [initialScript] = await tx
        .insert(scripts)
        .values({
          projectId: project.id,
          title: input.initialScriptTitle ?? input.title,
          language: input.language,
          formatId: input.formatId,
          content: {
            type: 'doc',
            content: [
              {
                type: 'sceneHeading',
                content: [],
              },
            ],
          },
          revision: 1,
          wordCount: 0,
        })
        .returning();

      return { project, initialScript };
    });

    return {
      id: created.project.id,
      ownerId: created.project.ownerId,
      title: created.project.title,
      description: created.project.description,
      projectType: created.project.projectType as ProjectType,
      status: created.project.status as ProjectStatus,
      scriptCount: created.initialScript ? 1 : 0,
      createdAt: created.project.createdAt.toISOString(),
      updatedAt: created.project.updatedAt.toISOString(),
      deletedAt: null,
      scripts: created.initialScript
        ? [
            {
              id: created.initialScript.id,
              projectId: created.initialScript.projectId,
              title: created.initialScript.title,
              language: created.initialScript.language as SupportedLanguage,
              formatId: created.initialScript.formatId,
              revision: created.initialScript.revision,
              wordCount: created.initialScript.wordCount,
              createdAt: created.initialScript.createdAt.toISOString(),
              updatedAt: created.initialScript.updatedAt.toISOString(),
              deletedAt: null,
            },
          ]
        : [],
    };
  }

  async findOne(userId: string, projectId: string): Promise<ProjectDetail> {
    const [project] = await this.database.db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.ownerId, userId)))
      .limit(1);

    if (!project) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const projectScripts = await this.database.db
      .select()
      .from(scripts)
      .where(and(eq(scripts.projectId, project.id), isNull(scripts.deletedAt)))
      .orderBy(desc(scripts.updatedAt));

    return {
      id: project.id,
      ownerId: project.ownerId,
      title: project.title,
      description: project.description,
      projectType: project.projectType as ProjectType,
      status: project.status as ProjectStatus,
      scriptCount: projectScripts.length,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
      deletedAt: project.deletedAt ? project.deletedAt.toISOString() : null,
      scripts: projectScripts.map((script) => ({
        id: script.id,
        projectId: script.projectId,
        title: script.title,
        language: script.language as SupportedLanguage,
        formatId: script.formatId,
        revision: script.revision,
        wordCount: script.wordCount,
        createdAt: script.createdAt.toISOString(),
        updatedAt: script.updatedAt.toISOString(),
        deletedAt: script.deletedAt ? script.deletedAt.toISOString() : null,
      })),
    };
  }

  async update(
    userId: string,
    projectId: string,
    input: UpdateProjectInput,
  ): Promise<ProjectDetail> {
    const [existing] = await this.database.db
      .select({ id: projects.id })
      .from(projects)
      .where(
        and(
          eq(projects.id, projectId),
          eq(projects.ownerId, userId),
          isNull(projects.deletedAt),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    await this.database.db
      .update(projects)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.projectType !== undefined ? { projectType: input.projectType } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(projects.id, projectId), eq(projects.ownerId, userId)));

    return this.findOne(userId, projectId);
  }

  async softDelete(userId: string, projectId: string): Promise<{ deleted: true }> {
    const [updated] = await this.database.db
      .update(projects)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(projects.id, projectId),
          eq(projects.ownerId, userId),
          isNull(projects.deletedAt),
        ),
      )
      .returning({ id: projects.id });

    if (!updated) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    return { deleted: true };
  }

  async restore(userId: string, projectId: string): Promise<ProjectDetail> {
    const [existing] = await this.database.db
      .select({ id: projects.id, deletedAt: projects.deletedAt })
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.ownerId, userId)))
      .limit(1);

    if (!existing) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    if (existing.deletedAt) {
      await this.assertCanCreateActiveProject(userId);
      await this.database.db
        .update(projects)
        .set({ deletedAt: null, updatedAt: new Date() })
        .where(and(eq(projects.id, projectId), eq(projects.ownerId, userId)));
    }

    return this.findOne(userId, projectId);
  }

  private async assertCanCreateActiveProject(userId: string): Promise<void> {
    const plan = await this.usersService.getActivePlan(userId);
    if (plan === 'pro') {
      return;
    }

    const [countResult] = await this.database.db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(projects)
      .where(and(eq(projects.ownerId, userId), isNull(projects.deletedAt)));

    const activeCount = Number(countResult?.count ?? 0);
    if (activeCount >= MAX_FREE_ACTIVE_PROJECTS) {
      throw new ForbiddenException({
        code: 'PLAN_LIMIT_REACHED',
        message: `Free plan allows up to ${MAX_FREE_ACTIVE_PROJECTS} active projects. Upgrade to Pro for unlimited projects.`,
        details: {
          limit: MAX_FREE_ACTIVE_PROJECTS,
          current: activeCount,
        },
      });
    }
  }
}
