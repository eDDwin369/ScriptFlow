import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  and,
  asc,
  eq,
  isNull,
  projects,
  scenes,
  scripts,
  sql,
} from '@scriptflow/database';
import type { SceneItem } from '@scriptflow/shared-types';
import type {
  CreateSceneInput,
  ReorderScenesInput,
  UpdateSceneInput,
} from '@scriptflow/validation';
import { DatabaseService } from '../../database/database.module.js';

@Injectable()
export class ScenesService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
  ) {}

  private async assertScriptOwnership(userId: string, scriptId: string) {
    const [row] = await this.database.db
      .select({ id: scripts.id })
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
  }

  private async assertSceneOwnership(userId: string, sceneId: string) {
    const [row] = await this.database.db
      .select({ scene: scenes })
      .from(scenes)
      .innerJoin(scripts, eq(scenes.scriptId, scripts.id))
      .innerJoin(projects, eq(scripts.projectId, projects.id))
      .where(
        and(
          eq(scenes.id, sceneId),
          eq(projects.ownerId, userId),
          isNull(scripts.deletedAt),
          isNull(projects.deletedAt),
        ),
      )
      .limit(1);

    if (!row) {
      throw new NotFoundException({
        code: 'SCENE_NOT_FOUND',
        message: 'Scene not found.',
      });
    }

    return row.scene;
  }

  async listByScript(userId: string, scriptId: string): Promise<SceneItem[]> {
    await this.assertScriptOwnership(userId, scriptId);

    return this.database.db
      .select()
      .from(scenes)
      .where(eq(scenes.scriptId, scriptId))
      .orderBy(asc(scenes.sortOrder));
  }

  async create(
    userId: string,
    scriptId: string,
    input: CreateSceneInput,
  ): Promise<SceneItem> {
    await this.assertScriptOwnership(userId, scriptId);

    const [countRow] = await this.database.db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(scenes)
      .where(eq(scenes.scriptId, scriptId));

    const nextNumber = Number(countRow?.count ?? 0) + 1;

    const [created] = await this.database.db
      .insert(scenes)
      .values({
        scriptId,
        nodeId: input.nodeId,
        sceneNumber: nextNumber,
        heading: input.heading,
        location: input.location ?? null,
        interiorExterior: input.interiorExterior ?? null,
        timeOfDay: input.timeOfDay ?? null,
        summary: input.summary ?? null,
        sortOrder: nextNumber,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create scene');
    }

    return created;
  }

  async update(
    userId: string,
    sceneId: string,
    input: UpdateSceneInput,
  ): Promise<SceneItem> {
    await this.assertSceneOwnership(userId, sceneId);

    const [updated] = await this.database.db
      .update(scenes)
      .set({
        ...(input.heading !== undefined ? { heading: input.heading } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.interiorExterior !== undefined
          ? { interiorExterior: input.interiorExterior }
          : {}),
        ...(input.timeOfDay !== undefined ? { timeOfDay: input.timeOfDay } : {}),
        ...(input.summary !== undefined ? { summary: input.summary } : {}),
      })
      .where(eq(scenes.id, sceneId))
      .returning();

    if (!updated) {
      throw new NotFoundException({
        code: 'SCENE_NOT_FOUND',
        message: 'Scene not found.',
      });
    }

    return updated;
  }

  async remove(userId: string, sceneId: string): Promise<{ deleted: true }> {
    await this.assertSceneOwnership(userId, sceneId);
    await this.database.db.delete(scenes).where(eq(scenes.id, sceneId));
    return { deleted: true };
  }

  async reorder(
    userId: string,
    scriptId: string,
    input: ReorderScenesInput,
  ): Promise<SceneItem[]> {
    await this.assertScriptOwnership(userId, scriptId);

    await this.database.db.transaction(async (tx) => {
      for (let i = 0; i < input.sceneIds.length; i += 1) {
        const sceneId = input.sceneIds[i]!;
        await tx
          .update(scenes)
          .set({ sortOrder: i + 1, sceneNumber: i + 1 })
          .where(and(eq(scenes.id, sceneId), eq(scenes.scriptId, scriptId)));
      }
    });

    return this.listByScript(userId, scriptId);
  }
}
