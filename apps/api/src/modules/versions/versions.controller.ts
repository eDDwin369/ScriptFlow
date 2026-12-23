import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createVersionSchema,
  type CreateVersionInput,
} from '@scriptflow/validation';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { AuthGuard, type AuthenticatedUser } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { VersionsService } from './versions.service.js';

@ApiTags('versions')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class VersionsController {
  constructor(
    @Inject(VersionsService) private readonly versionsService: VersionsService,
  ) {}

  @Get('scripts/:id/versions')
  @ApiOperation({ summary: 'List immutable version snapshots for a script' })
  listByScript(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) scriptId: string,
  ) {
    return this.versionsService.listByScript(user.id, scriptId);
  }

  @Post('scripts/:id/versions')
  @ApiOperation({ summary: 'Create an immutable version snapshot' })
  createSnapshot(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) scriptId: string,
    @Body(new ZodValidationPipe(createVersionSchema)) body: CreateVersionInput,
  ) {
    return this.versionsService.createSnapshot(user.id, scriptId, body);
  }

  @Get('versions/:id')
  @ApiOperation({ summary: 'Get a specific version snapshot' })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) versionId: string,
  ) {
    return this.versionsService.findOne(user.id, versionId);
  }

  @Post('versions/:id/restore')
  @ApiOperation({
    summary: 'Preserve current state as snapshot and restore selected version',
  })
  restore(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) versionId: string,
  ) {
    return this.versionsService.restore(user.id, versionId);
  }
}
