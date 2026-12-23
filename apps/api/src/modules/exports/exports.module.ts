import { Module } from '@nestjs/common';
import { ExportsController } from './exports.controller.js';
import { ExportsService } from './exports.service.js';
import { PdfRendererService } from './pdf-renderer.service.js';

@Module({
  controllers: [ExportsController],
  providers: [ExportsService, PdfRendererService],
  exports: [ExportsService],
})
export class ExportsModule {}
