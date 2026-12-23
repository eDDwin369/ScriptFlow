import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, subscriptions, users } from '@scriptflow/database';
import type { PlanTier, SupportedLanguage, UserProfile } from '@scriptflow/shared-types';
import type { UpdateProfileInput } from '@scriptflow/validation';
import { DatabaseService } from '../../database/database.module.js';

@Injectable()
export class UsersService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
  ) {}

  async getProfile(userId: string): Promise<UserProfile> {
    const [user] = await this.database.db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User not found.',
      });
    }

    const plan = await this.getActivePlan(userId);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      avatarUrl: user.avatarUrl,
      preferredLanguage: user.preferredLanguage as SupportedLanguage,
      preferredTemplate: user.preferredTemplate,
      writingExperience: user.writingExperience,
      onboardingCompleted: user.onboardingCompleted,
      plan,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile> {
    await this.database.db
      .update(users)
      .set({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.preferredLanguage !== undefined
          ? { preferredLanguage: input.preferredLanguage }
          : {}),
        ...(input.preferredTemplate !== undefined
          ? { preferredTemplate: input.preferredTemplate }
          : {}),
        ...(input.writingExperience !== undefined
          ? { writingExperience: input.writingExperience }
          : {}),
        ...(input.onboardingCompleted !== undefined
          ? { onboardingCompleted: input.onboardingCompleted }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    return this.getProfile(userId);
  }

  async getActivePlan(userId: string): Promise<PlanTier> {
    const [activeSub] = await this.database.db
      .select({ plan: subscriptions.plan })
      .from(subscriptions)
      .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, 'active')))
      .orderBy(desc(subscriptions.currentPeriodEnd))
      .limit(1);

    return activeSub?.plan === 'pro' ? 'pro' : 'free';
  }
}
