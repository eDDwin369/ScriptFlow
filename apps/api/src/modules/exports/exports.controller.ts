import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { exportPdfSchema, type ExportPdfInput } from '@scriptflow/validation';
import type { Response } from 'express';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { AuthGuard, type AuthenticatedUser } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ExportsService } from './exports.service.js';

@ApiTags('exports')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class ExportsController {
  constructor(
    @Inject(ExportsService) private readonly exportsService: ExportsService,
  ) {}

  @Get('scripts/:id/exports')
  @ApiOperation({ summary: 'List export history for a script' })
  listByScript(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) scriptId: string,
  ) {
    return this.exportsService.listByScript(user.id, scriptId);
  }

  @Post('scripts/:id/export/pdf')
  @ApiOperation({ summary: 'Render and export screenplay as A4 PDF' })
  exportPdf(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) scriptId: string,
    @Body(new ZodValidationPipe(exportPdfSchema)) body: ExportPdfInput,
  ) {
    return this.exportsService.exportPdf(user.id, scriptId, body);
  }

  @Get('exports/:id')
  @ApiOperation({ summary: 'Get export job status' })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) exportId: string,
  ) {
    return this.exportsService.findOne(user.id, exportId);
  }

  @Get('exports/:id/download')
  @ApiOperation({ summary: 'Get signed R2 download URL for exported PDF' })
  getDownloadUrl(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) exportId: string,
  ) {
    return this.exportsService.getDownloadUrl(user.id, exportId);
  }

  @Get('exports/:id/file')
  @ApiOperation({ summary: 'Download locally stored PDF in development mode' })
  async downloadLocalFile(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) exportId: string,
    @Res() res: Response,
  ) {
    const buffer = await this.exportsService.getLocalFileBuffer(
      user.id,
      exportId,
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="screenplay-${exportId}.pdf"`,
    );
    res.send(buffer);
  }
}
