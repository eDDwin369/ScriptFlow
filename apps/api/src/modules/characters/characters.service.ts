import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, characters, eq, isNull, projects } from '@scriptflow/database';
import type { CharacterItem } from '@scriptflow/shared-types';
import type {
  CreateCharacterInput,
  UpdateCharacterInput,
} from '@scriptflow/validation';
import { DatabaseService } from '../../database/database.module.js';

@Injectable()
export class CharactersService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
  ) {}

  private async assertProjectOwnership(userId: string, projectId: string) {
    const [row] = await this.database.db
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

    if (!row) {
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Project not found.',
      });
    }
  }

  private async assertCharacterOwnership(userId: string, characterId: string) {
    const [row] = await this.database.db
      .select({ character: characters })
      .from(characters)
      .innerJoin(projects, eq(characters.projectId, projects.id))
      .where(
        and(
          eq(characters.id, characterId),
          eq(projects.ownerId, userId),
          isNull(projects.deletedAt),
        ),
      )
      .limit(1);

    if (!row) {
      throw new NotFoundException({
        code: 'CHARACTER_NOT_FOUND',
        message: 'Character not found.',
      });
    }

    return row.character;
  }

  private toDto(row: typeof characters.$inferSelect): CharacterItem {
    return {
      id: row.id,
      projectId: row.projectId,
      name: row.name,
      aliases: row.aliases,
      age: row.age,
      description: row.description,
      characterArc: row.characterArc,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async listByProject(
    userId: string,
    projectId: string,
  ): Promise<CharacterItem[]> {
    await this.assertProjectOwnership(userId, projectId);

    const rows = await this.database.db
      .select()
      .from(characters)
      .where(eq(characters.projectId, projectId))
      .orderBy(asc(characters.name));

    return rows.map((row) => this.toDto(row));
  }

  async create(
    userId: string,
    projectId: string,
    input: CreateCharacterInput,
  ): Promise<CharacterItem> {
    await this.assertProjectOwnership(userId, projectId);

    const [created] = await this.database.db
      .insert(characters)
      .values({
        projectId,
        name: input.name,
        aliases: input.aliases,
        age: input.age ?? null,
        description: input.description ?? null,
        characterArc: input.characterArc ?? null,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create character');
    }

    return this.toDto(created);
  }

  async update(
    userId: string,
    characterId: string,
    input: UpdateCharacterInput,
  ): Promise<CharacterItem> {
    await this.assertCharacterOwnership(userId, characterId);

    const [updated] = await this.database.db
      .update(characters)
      .set({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.aliases !== undefined ? { aliases: input.aliases } : {}),
        ...(input.age !== undefined ? { age: input.age } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.characterArc !== undefined
          ? { characterArc: input.characterArc }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(characters.id, characterId))
      .returning();

    if (!updated) {
      throw new NotFoundException({
        code: 'CHARACTER_NOT_FOUND',
        message: 'Character not found.',
      });
    }

    return this.toDto(updated);
  }

  async remove(userId: string, characterId: string): Promise<{ deleted: true }> {
    await this.assertCharacterOwnership(userId, characterId);
    await this.database.db.delete(characters).where(eq(characters.id, characterId));
    return { deleted: true };
  }
}
