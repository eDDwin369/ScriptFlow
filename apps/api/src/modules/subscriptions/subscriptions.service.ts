import {
  BadRequestException,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { and, eq, subscriptions } from '@scriptflow/database';
import type { CheckoutInput } from '@scriptflow/validation';
import crypto from 'node:crypto';
import { DatabaseService } from '../../database/database.module.js';
import { EntitlementService } from './entitlement.service.js';

@Injectable()
export class SubscriptionsService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(EntitlementService)
    private readonly entitlementService: EntitlementService,
  ) {}

  async getCurrent(userId: string) {
    const limits = await this.entitlementService.getUserLimits(userId);
    return {
      ...limits,
      pricing: {
        monthlyInr: 149,
        yearlyInr: 1499,
      },
    };
  }

  async createCheckout(userId: string, input: CheckoutInput) {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const planId =
      input.billingCycle === 'yearly'
        ? process.env.RAZORPAY_PRO_YEARLY_PLAN_ID
        : process.env.RAZORPAY_PRO_MONTHLY_PLAN_ID;

    if (!keyId || !keySecret || !planId) {
      throw new ServiceUnavailableException({
        code: 'PAYMENT_NOT_CONFIGURED',
        message:
          'Razorpay credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, plan IDs) are not configured in .env.',
      });
    }

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/subscriptions', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        plan_id: planId,
        total_count: input.billingCycle === 'yearly' ? 10 : 120,
        customer_notify: 1,
        notes: {
          userId,
          billingCycle: input.billingCycle,
        },
      }),
    });

    if (!response.ok) {
      throw new BadRequestException({
        code: 'RAZORPAY_ERROR',
        message: 'Unable to initiate Razorpay subscription checkout.',
      });
    }

    const data = (await response.json()) as {
      id: string;
      short_url?: string;
    };

    return {
      subscriptionId: data.id,
      checkoutUrl: data.short_url ?? null,
      keyId,
    };
  }

  async cancel(userId: string) {
    await this.database.db
      .update(subscriptions)
      .set({ status: 'cancelled' })
      .where(
        and(eq(subscriptions.userId, userId), eq(subscriptions.status, 'active')),
      );

    return { cancelled: true };
  }

  async handleRazorpayWebhook(signature: string | undefined, rawBody: string) {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new ServiceUnavailableException({
        code: 'WEBHOOK_NOT_CONFIGURED',
        message: 'RAZORPAY_WEBHOOK_SECRET is not configured.',
      });
    }

    if (!signature) {
      throw new UnauthorizedException({
        code: 'INVALID_WEBHOOK_SIGNATURE',
        message: 'Missing Razorpay webhook signature.',
      });
    }

    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSignature);
    if (
      sigBuf.length !== expBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expBuf)
    ) {
      throw new UnauthorizedException({
        code: 'INVALID_WEBHOOK_SIGNATURE',
        message: 'Invalid Razorpay webhook signature.',
      });
    }

    const payload = JSON.parse(rawBody) as {
      event: string;
      payload?: {
        subscription?: {
          entity?: {
            id: string;
            notes?: { userId?: string };
            current_start?: number;
            current_end?: number;
          };
        };
      };
    };

    const sub = payload.payload?.subscription?.entity;
    if (!sub?.id) {
      return { received: true };
    }

    const userId = sub.notes?.userId;
    const periodStart = sub.current_start
      ? new Date(sub.current_start * 1000)
      : new Date();
    const periodEnd = sub.current_end
      ? new Date(sub.current_end * 1000)
      : null;

    if (
      payload.event === 'subscription.activated' ||
      payload.event === 'subscription.charged'
    ) {
      if (userId) {
        // Idempotent upsert keyed by provider_subscription_id
        await this.database.db
          .insert(subscriptions)
          .values({
            userId,
            plan: 'pro',
            status: 'active',
            provider: 'razorpay',
            providerSubscriptionId: sub.id,
            currentPeriodStart: periodStart,
            currentPeriodEnd: periodEnd,
          })
          .onConflictDoUpdate({
            target: subscriptions.providerSubscriptionId,
            set: {
              plan: 'pro',
              status: 'active',
              currentPeriodStart: periodStart,
              currentPeriodEnd: periodEnd,
            },
          });
      }
    } else if (
      payload.event === 'subscription.cancelled' ||
      payload.event === 'subscription.halted'
    ) {
      await this.database.db
        .update(subscriptions)
        .set({
          status:
            payload.event === 'subscription.cancelled'
              ? 'cancelled'
              : 'past_due',
        })
        .where(eq(subscriptions.providerSubscriptionId, sub.id));
    }

    return { received: true };
  }
}
