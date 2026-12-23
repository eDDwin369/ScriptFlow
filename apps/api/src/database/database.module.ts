import { Global, Injectable, Module, OnModuleDestroy } from '@nestjs/common';
import { createDatabase, Database } from '@scriptflow/database';
import { validateEnv } from '../config/env.js';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly instance: Database;

  constructor() {
    const env = validateEnv();
    this.instance = createDatabase(env.DATABASE_URL);
  }

  get db() {
    return this.instance.db;
  }

  async onModuleDestroy() {
    await this.instance.pool.end();
  }
}

@Global()
@Module({
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
