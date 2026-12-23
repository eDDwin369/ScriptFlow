import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createScriptSchema,
  saveScriptContentSchema,
  updateScriptSchema,
  type CreateScriptInput,
  type SaveScriptContentInput,
  type UpdateScriptInput,
} from '@scriptflow/validation';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { AuthGuard, type AuthenticatedUser } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ScriptsService } from './scripts.service.js';

@ApiTags('scripts')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('scripts')
export class ScriptsController {
  constructor(
    @Inject(ScriptsService) private readonly scriptsService: ScriptsService,
  ) {}

  @Get(':id')
  @ApiOperation({ summary: 'Get screenplay document and revision' })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.scriptsService.findOne(user.id, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new script inside an owned project' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createScriptSchema)) body: CreateScriptInput,
  ) {
    return this.scriptsService.create(user.id, body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update script title, language, or template' })
  updateMetadata(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateScriptSchema)) body: UpdateScriptInput,
  ) {
    return this.scriptsService.updateMetadata(user.id, id, body);
  }

  @Put(':id/content')
  @ApiOperation({ summary: 'Save screenplay content with optimistic concurrency' })
  saveContent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(saveScriptContentSchema))
    body: SaveScriptContentInput,
  ) {
    return this.scriptsService.saveContent(user.id, id, body);
  }

  @Get(':id/statistics')
  @ApiOperation({ summary: 'Get live screenplay scenes, characters, and statistics' })
  getStatistics(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.scriptsService.getStatistics(user.id, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete script' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.scriptsService.softDelete(user.id, id);
  }
}
