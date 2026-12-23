import { Inject, Injectable } from '@nestjs/common';
import type { EntitlementLimits, PlanTier } from '@scriptflow/shared-types';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class EntitlementService {
  constructor(
    @Inject(UsersService) private readonly usersService: UsersService,
  ) {}

  getLimitsForPlan(plan: PlanTier): EntitlementLimits {
    if (plan === 'pro') {
      return {
        plan: 'pro',
        maxActiveProjects: null,
        versionRetentionDays: null,
        advancedExport: true,
        customTemplates: true,
      };
    }

    return {
      plan: 'free',
      maxActiveProjects: 2,
      versionRetentionDays: 30,
      advancedExport: false,
      customTemplates: false,
    };
  }

  async getUserLimits(userId: string): Promise<EntitlementLimits> {
    const plan = await this.usersService.getActivePlan(userId);
    return this.getLimitsForPlan(plan);
  }
}
