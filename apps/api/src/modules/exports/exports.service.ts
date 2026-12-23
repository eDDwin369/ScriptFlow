import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  and,
  desc,
  eq,
  exportsTable,
  isNull,
  projects,
  scripts,
} from '@scriptflow/database';
import {
  getFormatTemplate,
  renderScreenplayHtml,
} from '@scriptflow/formatting-engine';
import { parseScreenplay } from '@scriptflow/screenplay-engine';
import type { ExportRecord } from '@scriptflow/shared-types';
import type { ExportPdfInput } from '@scriptflow/validation';
import { DatabaseService } from '../../database/database.module.js';
import { R2StorageService } from '../../storage/r2-storage.service.js';
import { PdfRendererService } from './pdf-renderer.service.js';

@Injectable()
export class ExportsService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(R2StorageService) private readonly storage: R2StorageService,
    @Inject(PdfRendererService)
    private readonly pdfRenderer: PdfRendererService,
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

  private toDto(row: typeof exportsTable.$inferSelect): ExportRecord {
    return {
      id: row.id,
      scriptId: row.scriptId,
      fileType: row.fileType as 'pdf' | 'docx',
      status: row.status as ExportRecord['status'],
      revision: row.revision,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async listByScript(
    userId: string,
    scriptId: string,
  ): Promise<ExportRecord[]> {
    await this.assertScriptOwnership(userId, scriptId);
    const rows = await this.database.db
      .select()
      .from(exportsTable)
      .where(eq(exportsTable.scriptId, scriptId))
      .orderBy(desc(exportsTable.createdAt));

    return rows.map((row) => this.toDto(row));
  }

  async exportPdf(
    userId: string,
    scriptId: string,
    input: ExportPdfInput,
  ): Promise<ExportRecord> {
    const script = await this.assertScriptOwnership(userId, scriptId);

    const [record] = await this.database.db
      .insert(exportsTable)
      .values({
        scriptId: script.id,
        userId,
        fileType: 'pdf',
        status: 'processing',
        revision: script.revision,
      })
      .returning();

    if (!record) {
      throw new Error('Failed to create export record');
    }

    try {
      const parsedDoc = parseScreenplay(script.content);
      const template = getFormatTemplate(script.formatId);
      const html = renderScreenplayHtml(parsedDoc, template, {
        title: script.title,
        authorName: input.authorName,
        pageSize: input.pageSize,
        fontFamily: input.fontFamily,
        fontSizePt: input.fontSizePt,
        includeTitlePage: input.includeTitlePage,
        includePageNumbers: input.includePageNumbers,
        includeSceneNumbers: input.includeSceneNumbers,
        includeNotes: input.includeNotes,
      });

      const pdfBuffer = await this.pdfRenderer.renderHtmlToPdf(
        html,
        input.pageSize,
      );

      const storageKey = `exports/${userId}/${script.id}/${record.id}.pdf`;
      await this.storage.uploadPdf(storageKey, pdfBuffer);

      const [updated] = await this.database.db
        .update(exportsTable)
        .set({
          storagePath: storageKey,
          status: 'completed',
        })
        .where(eq(exportsTable.id, record.id))
        .returning();

      return this.toDto(updated ?? record);
    } catch (err) {
      await this.database.db
        .update(exportsTable)
        .set({ status: 'failed' })
        .where(eq(exportsTable.id, record.id));
      throw err;
    }
  }

  async findOne(userId: string, exportId: string): Promise<ExportRecord> {
    const [row] = await this.database.db
      .select({ exp: exportsTable })
      .from(exportsTable)
      .innerJoin(scripts, eq(exportsTable.scriptId, scripts.id))
      .innerJoin(projects, eq(scripts.projectId, projects.id))
      .where(
        and(eq(exportsTable.id, exportId), eq(projects.ownerId, userId)),
      )
      .limit(1);

    if (!row) {
      throw new NotFoundException({
        code: 'EXPORT_NOT_FOUND',
        message: 'Export record not found.',
      });
    }

    return this.toDto(row.exp);
  }

  async getDownloadUrl(
    userId: string,
    exportId: string,
  ): Promise<{ url: string }> {
    const [row] = await this.database.db
      .select({ exp: exportsTable })
      .from(exportsTable)
      .innerJoin(scripts, eq(exportsTable.scriptId, scripts.id))
      .innerJoin(projects, eq(scripts.projectId, projects.id))
      .where(
        and(eq(exportsTable.id, exportId), eq(projects.ownerId, userId)),
      )
      .limit(1);

    if (!row || !row.exp.storagePath) {
      throw new NotFoundException({
        code: 'EXPORT_NOT_FOUND',
        message: 'Export file not found.',
      });
    }

    const url = await this.storage.getSignedDownloadUrl(
      row.exp.storagePath,
      exportId,
    );
    return { url };
  }

  async getLocalFileBuffer(
    userId: string,
    exportId: string,
  ): Promise<Buffer> {
    const [row] = await this.database.db
      .select({ exp: exportsTable })
      .from(exportsTable)
      .innerJoin(scripts, eq(exportsTable.scriptId, scripts.id))
      .innerJoin(projects, eq(scripts.projectId, projects.id))
      .where(
        and(eq(exportsTable.id, exportId), eq(projects.ownerId, userId)),
      )
      .limit(1);

    if (!row || !row.exp.storagePath) {
      throw new NotFoundException({
        code: 'EXPORT_NOT_FOUND',
        message: 'Export file not found.',
      });
    }

    return this.storage.readLocalFile(row.exp.storagePath);
  }
}
