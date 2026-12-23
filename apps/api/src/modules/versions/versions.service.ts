import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  and,
  desc,
  eq,
  gte,
  isNull,
  projects,
  scripts,
  scriptVersions,
  sql,
} from '@scriptflow/database';
import { calculateStatistics, parseScreenplay } from '@scriptflow/screenplay-engine';
import type {
  ScriptDetail,
  ScriptVersionDetail,
  ScriptVersionSummary,
  SupportedLanguage,
} from '@scriptflow/shared-types';
import type { CreateVersionInput } from '@scriptflow/validation';
import { DatabaseService } from '../../database/database.module.js';
import { UsersService } from '../users/users.service.js';

const FREE_VERSION_RETENTION_DAYS = 30;

@Injectable()
export class VersionsService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(UsersService) private readonly usersService: UsersService,
  ) {}

  private async assertScriptOwnership(userId: string, scriptId: string) {
    const [row] = await this.database.db
      .select({ script: scripts })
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

    return row.script;
  }

  private async assertVersionOwnership(userId: string, versionId: string) {
    const [row] = await this.database.db
      .select({ version: scriptVersions, script: scripts })
      .from(scriptVersions)
      .innerJoin(scripts, eq(scriptVersions.scriptId, scripts.id))
      .innerJoin(projects, eq(scripts.projectId, projects.id))
      .where(
        and(
          eq(scriptVersions.id, versionId),
          eq(projects.ownerId, userId),
          isNull(scripts.deletedAt),
          isNull(projects.deletedAt),
        ),
      )
      .limit(1);

    if (!row) {
      throw new NotFoundException({
        code: 'VERSION_NOT_FOUND',
        message: 'Version snapshot not found.',
      });
    }

    return row;
  }

  async listByScript(
    userId: string,
    scriptId: string,
  ): Promise<ScriptVersionSummary[]> {
    await this.assertScriptOwnership(userId, scriptId);
    const plan = await this.usersService.getActivePlan(userId);

    const conditions = [eq(scriptVersions.scriptId, scriptId)];
    if (plan === 'free') {
      const cutoff = new Date(
        Date.now() - FREE_VERSION_RETENTION_DAYS * 24 * 60 * 60 * 1000,
      );
      conditions.push(gte(scriptVersions.createdAt, cutoff));
    }

    const rows = await this.database.db
      .select({
        id: scriptVersions.id,
        scriptId: scriptVersions.scriptId,
        versionNumber: scriptVersions.versionNumber,
        description: scriptVersions.description,
        createdBy: scriptVersions.createdBy,
        createdAt: scriptVersions.createdAt,
      })
      .from(scriptVersions)
      .where(and(...conditions))
      .orderBy(desc(scriptVersions.versionNumber));

    return rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async createSnapshot(
    userId: string,
    scriptId: string,
    input: CreateVersionInput,
  ): Promise<ScriptVersionSummary> {
    const script = await this.assertScriptOwnership(userId, scriptId);

    const [maxRow] = await this.database.db
      .select({
        maxVersion: sql<number>`coalesce(max(${scriptVersions.versionNumber}), 0)`,
      })
      .from(scriptVersions)
      .where(eq(scriptVersions.scriptId, scriptId));

    const nextVersion = Number(maxRow?.maxVersion ?? 0) + 1;

    const [created] = await this.database.db
      .insert(scriptVersions)
      .values({
        scriptId,
        versionNumber: nextVersion,
        contentSnapshot: script.content,
        description: input.description ?? `Version ${nextVersion}`,
        createdBy: userId,
      })
      .returning({
        id: scriptVersions.id,
        scriptId: scriptVersions.scriptId,
        versionNumber: scriptVersions.versionNumber,
        description: scriptVersions.description,
        createdBy: scriptVersions.createdBy,
        createdAt: scriptVersions.createdAt,
      });

    if (!created) {
      throw new Error('Failed to create version snapshot');
    }

    return {
      ...created,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async findOne(userId: string, versionId: string): Promise<ScriptVersionDetail> {
    const { version } = await this.assertVersionOwnership(userId, versionId);
    return {
      id: version.id,
      scriptId: version.scriptId,
      versionNumber: version.versionNumber,
      description: version.description,
      createdBy: version.createdBy,
      createdAt: version.createdAt.toISOString(),
      contentSnapshot: version.contentSnapshot,
    };
  }

  async restore(userId: string, versionId: string): Promise<ScriptDetail> {
    const { version, script } = await this.assertVersionOwnership(
      userId,
      versionId,
    );

    const restoredScript = await this.database.db.transaction(async (tx) => {
      const [maxRow] = await tx
        .select({
          maxVersion: sql<number>`coalesce(max(${scriptVersions.versionNumber}), 0)`,
        })
        .from(scriptVersions)
        .where(eq(scriptVersions.scriptId, script.id));

      const nextVersion = Number(maxRow?.maxVersion ?? 0) + 1;

      // Preserve current state before restoring
      await tx.insert(scriptVersions).values({
        scriptId: script.id,
        versionNumber: nextVersion,
        contentSnapshot: script.content,
        description: `Auto-backup before restoring v${version.versionNumber}`,
        createdBy: userId,
      });

      const stats = calculateStatistics(parseScreenplay(version.contentSnapshot));

      const [updated] = await tx
        .update(scripts)
        .set({
          content: version.contentSnapshot,
          revision: sql`${scripts.revision} + 1`,
          wordCount: stats.wordCount,
          updatedAt: new Date(),
        })
        .where(eq(scripts.id, script.id))
        .returning();

      if (!updated) {
        throw new Error('Failed to restore script version');
      }

      return updated;
    });

    return {
      id: restoredScript.id,
      projectId: restoredScript.projectId,
      title: restoredScript.title,
      language: restoredScript.language as SupportedLanguage,
      formatId: restoredScript.formatId,
      content: restoredScript.content,
      revision: restoredScript.revision,
      wordCount: restoredScript.wordCount,
      createdAt: restoredScript.createdAt.toISOString(),
      updatedAt: restoredScript.updatedAt.toISOString(),
      deletedAt: restoredScript.deletedAt
        ? restoredScript.deletedAt.toISOString()
        : null,
    };
  }
}
