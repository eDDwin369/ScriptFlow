import { Controller, Get, Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CharactersModule } from './modules/characters/characters.module.js';
import { ExportsModule } from './modules/exports/exports.module.js';
import { ProjectsModule } from './modules/projects/projects.module.js';
import { ScenesModule } from './modules/scenes/scenes.module.js';
import { ScriptsModule } from './modules/scripts/scripts.module.js';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { VersionsModule } from './modules/versions/versions.module.js';
import { StorageModule } from './storage/storage.module.js';

@Controller('health')
class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'scriptflow-api' };
  }
}

@Module({
  imports: [
    DatabaseModule,
    StorageModule,
    AuthModule,
    UsersModule,
    ProjectsModule,
    ScriptsModule,
    ScenesModule,
    CharactersModule,
    VersionsModule,
    ExportsModule,
    SubscriptionsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
