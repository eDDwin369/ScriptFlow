import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  and,
  eq,
  isNull,
  projects,
  scripts,
  sql,
} from '@scriptflow/database';
import {
  getScreenplayMetadata,
  parseScreenplay,
} from '@scriptflow/screenplay-engine';
import type {
  SaveScriptContentResponse,
  ScriptDetail,
  SupportedLanguage,
} from '@scriptflow/shared-types';
import type {
  CreateScriptInput,
  SaveScriptContentInput,
  UpdateScriptInput,
} from '@scriptflow/validation';
import { DatabaseService } from '../../database/database.module.js';

@Injectable()
export class ScriptsService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
  ) {}

  async findOne(userId: string, scriptId: string): Promise<ScriptDetail> {
    const [row] = await this.database.db
      .select({
        script: scripts,
      })
      .from(scripts)
      .innerJoin(projects, eq(scripts.projectId, projects.id))
      .where(
        and(
          eq(scripts.id, scriptId),
          eq(projects.ownerId, userId),
          isNull(scripts.deletedAt),
          isNull(projects.deletedAt),
        ),
      )
      .limit(1);

    if (!row) {
      throw new NotFoundException({
        code: 'SCRIPT_NOT_FOUND',
        message: 'Script not found.',
      });
    }

    const s = row.script;
    return {
      id: s.id,
      projectId: s.projectId,
      title: s.title,
      language: s.language as SupportedLanguage,
      formatId: s.formatId,
      content: s.content,
      revision: s.revision,
      wordCount: s.wordCount,
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
      deletedAt: s.deletedAt ? s.deletedAt.toISOString() : null,
    };
  }

  async create(userId: string, input: CreateScriptInput): Promise<ScriptDetail> {
    const [project] = await this.database.db
      .select({ id: projects.id })
      .from(projects)
      .where(
        and(
          eq(projects.id, input.projectId),
          eq(projects.ownerId, userId),
          isNull(projects.deletedAt),
        ),
      )
      .limit(1);

    if (!project) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }

    const [created] = await this.database.db
      .insert(scripts)
      .values({
        projectId: project.id,
        title: input.title,
        language: input.language,
        formatId: input.formatId,
        content: {
          type: 'doc',
          content: [{ type: 'sceneHeading', content: [] }],
        },
        revision: 1,
        wordCount: 0,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create script');
    }

    return {
      id: created.id,
      projectId: created.projectId,
      title: created.title,
      language: created.language as SupportedLanguage,
      formatId: created.formatId,
      content: created.content,
      revision: created.revision,
      wordCount: created.wordCount,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
      deletedAt: null,
    };
  }

  async updateMetadata(
    userId: string,
    scriptId: string,
    input: UpdateScriptInput,
  ): Promise<ScriptDetail> {
    await this.findOne(userId, scriptId);

    await this.database.db
      .update(scripts)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.language !== undefined ? { language: input.language } : {}),
        ...(input.formatId !== undefined ? { formatId: input.formatId } : {}),
        updatedAt: new Date(),
      })
      .where(eq(scripts.id, scriptId));

    return this.findOne(userId, scriptId);
  }

  async saveContent(
    userId: string,
    scriptId: string,
    input: SaveScriptContentInput,
  ): Promise<SaveScriptContentResponse> {
    const existing = await this.findOne(userId, scriptId);

    let parsedDoc;
    try {
      parsedDoc = parseScreenplay(input.content);
    } catch (err) {
      throw new BadRequestException({
        code: 'INVALID_SCREENPLAY_DOCUMENT',
        message: err instanceof Error ? err.message : 'Invalid screenplay document.',
      });
    }

    const metadata = getScreenplayMetadata(parsedDoc);
    const now = new Date();

    const [updated] = await this.database.db
      .update(scripts)
      .set({
        content: parsedDoc as unknown as Record<string, unknown>,
        revision: sql`${scripts.revision} + 1`,
        wordCount: metadata.statistics.wordCount,
        updatedAt: now,
      })
      .where(
        and(
          eq(scripts.id, existing.id),
          eq(scripts.revision, input.expectedRevision),
        ),
      )
      .returning({
        id: scripts.id,
        revision: scripts.revision,
        wordCount: scripts.wordCount,
        updatedAt: scripts.updatedAt,
      });

    if (!updated) {
      const current = await this.findOne(userId, scriptId);
      throw new ConflictException({
        code: 'REVISION_CONFLICT',
        message: 'The screenplay has been updated elsewhere.',
        details: {
          currentRevision: current.revision,
        },
      });
    }

    return {
      id: updated.id,
      revision: updated.revision,
      wordCount: updated.wordCount,
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  async getStatistics(userId: string, scriptId: string) {
    const script = await this.findOne(userId, scriptId);
    const parsed = parseScreenplay(script.content);
    return getScreenplayMetadata(parsed);
  }

  async softDelete(userId: string, scriptId: string): Promise<{ deleted: true }> {
    await this.findOne(userId, scriptId);

    await this.database.db
      .update(scripts)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(scripts.id, scriptId));

    return { deleted: true };
  }
}
