import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { EntitlementService } from './entitlement.service.js';
import { SubscriptionsController } from './subscriptions.controller.js';
import { SubscriptionsService } from './subscriptions.service.js';

@Module({
  imports: [UsersModule],
  controllers: [SubscriptionsController],
  providers: [EntitlementService, SubscriptionsService],
  exports: [EntitlementService, SubscriptionsService],
})
export class SubscriptionsModule {}
