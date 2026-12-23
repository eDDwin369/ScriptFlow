import { Controller, Get, Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ProjectsModule } from './modules/projects/projects.module.js';
import { UsersModule } from './modules/users/users.module.js';

@Controller('health')
class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'scriptflow-api' };
  }
}

@Module({
  imports: [DatabaseModule, AuthModule, UsersModule, ProjectsModule],
  controllers: [HealthController],
})
export class AppModule {}
