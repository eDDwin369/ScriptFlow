import { Global, Module } from '@nestjs/common';
import { validateEnv } from '../../config/env.js';
import { DatabaseService } from '../../database/database.module.js';
import { AuthGuard, BETTER_AUTH_TOKEN } from './auth.guard.js';
import { createBetterAuth } from './auth.instance.js';

@Global()
@Module({
  providers: [
    {
      provide: BETTER_AUTH_TOKEN,
      inject: [DatabaseService],
      useFactory: (databaseService: DatabaseService) => {
        const env = validateEnv();
        return createBetterAuth(databaseService.db, env);
      },
    },
    AuthGuard,
  ],
  exports: [BETTER_AUTH_TOKEN, AuthGuard],
})
export class AuthModule {}
