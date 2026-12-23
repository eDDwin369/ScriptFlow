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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createSceneSchema,
  reorderScenesSchema,
  updateSceneSchema,
  type CreateSceneInput,
  type ReorderScenesInput,
  type UpdateSceneInput,
} from '@scriptflow/validation';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { AuthGuard, type AuthenticatedUser } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ScenesService } from './scenes.service.js';

@ApiTags('scenes')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class ScenesController {
  constructor(
    @Inject(ScenesService) private readonly scenesService: ScenesService,
  ) {}

  @Get('scripts/:id/scenes')
  @ApiOperation({ summary: 'List ordered scenes for a script' })
  listByScript(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) scriptId: string,
  ) {
    return this.scenesService.listByScript(user.id, scriptId);
  }

  @Post('scripts/:id/scenes')
  @ApiOperation({ summary: 'Create a scene entry' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) scriptId: string,
    @Body(new ZodValidationPipe(createSceneSchema)) body: CreateSceneInput,
  ) {
    return this.scenesService.create(user.id, scriptId, body);
  }

  @Patch('scenes/:id')
  @ApiOperation({ summary: 'Update scene metadata or summary' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) sceneId: string,
    @Body(new ZodValidationPipe(updateSceneSchema)) body: UpdateSceneInput,
  ) {
    return this.scenesService.update(user.id, sceneId, body);
  }

  @Delete('scenes/:id')
  @ApiOperation({ summary: 'Delete scene metadata entry' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) sceneId: string,
  ) {
    return this.scenesService.remove(user.id, sceneId);
  }

  @Patch('scripts/:id/scenes/reorder')
  @ApiOperation({ summary: 'Reorder scenes for a script' })
  reorder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) scriptId: string,
    @Body(new ZodValidationPipe(reorderScenesSchema)) body: ReorderScenesInput,
  ) {
    return this.scenesService.reorder(user.id, scriptId, body);
  }
}
