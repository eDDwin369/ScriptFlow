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
  createCharacterSchema,
  updateCharacterSchema,
  type CreateCharacterInput,
  type UpdateCharacterInput,
} from '@scriptflow/validation';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { AuthGuard, type AuthenticatedUser } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { CharactersService } from './characters.service.js';

@ApiTags('characters')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class CharactersController {
  constructor(
    @Inject(CharactersService)
    private readonly charactersService: CharactersService,
  ) {}

  @Get('projects/:id/characters')
  @ApiOperation({ summary: 'List characters in a project' })
  listByProject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) projectId: string,
  ) {
    return this.charactersService.listByProject(user.id, projectId);
  }

  @Post('projects/:id/characters')
  @ApiOperation({ summary: 'Create a character in a project' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) projectId: string,
    @Body(new ZodValidationPipe(createCharacterSchema))
    body: CreateCharacterInput,
  ) {
    return this.charactersService.create(user.id, projectId, body);
  }

  @Patch('characters/:id')
  @ApiOperation({ summary: 'Update character profile' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) characterId: string,
    @Body(new ZodValidationPipe(updateCharacterSchema))
    body: UpdateCharacterInput,
  ) {
    return this.charactersService.update(user.id, characterId, body);
  }

  @Delete('characters/:id')
  @ApiOperation({ summary: 'Delete character' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) characterId: string,
  ) {
    return this.charactersService.remove(user.id, characterId);
  }
}
