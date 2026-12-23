import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { accounts, sessions, users, verifications } from '@scriptflow/database';
import type { Database } from '@scriptflow/database';
import type { AppEnv } from '../../config/env.js';

export function createBetterAuth(db: Database['db'], env: AppEnv) {
  const hasGoogleOAuth = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

  return betterAuth({
    basePath: '/api/v1/auth',
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [env.WEB_URL],
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    ...(hasGoogleOAuth
      ? {
          socialProviders: {
            google: {
              clientId: env.GOOGLE_CLIENT_ID!,
              clientSecret: env.GOOGLE_CLIENT_SECRET!,
            },
          },
        }
      : {}),
    user: {
      fields: {
        image: 'avatarUrl',
      },
    },
    advanced: {
      generateId: false,
      ...(env.NODE_ENV === 'production'
        ? {
            defaultCookieAttributes: {
              sameSite: 'none' as const,
              secure: true,
            },
          }
        : {}),
    },
  });
}

export type BetterAuthInstance = ReturnType<typeof createBetterAuth>;
