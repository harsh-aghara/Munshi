import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { getConfiguredEnv } from '@/server/env';

const googleClientId = getConfiguredEnv('GOOGLE_CLIENT_ID');
const googleClientSecret = getConfiguredEnv('GOOGLE_CLIENT_SECRET');
const betterAuthSecret =
  getConfiguredEnv('BETTER_AUTH_SECRET') || 'munshi-dev-secret-change-in-production-32b';

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
    usePlural: true,
  }),
  secret: betterAuthSecret,
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
  ...(googleClientId && googleClientSecret
    ? {
        socialProviders: {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
            overrideUserInfoOnSignIn: true,
          },
        },
      }
    : {}),
  user: {
    deleteUser: {
      enabled: true,
    },
  },
  account: {
    encryptOAuthTokens: true,
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: ['cf-connecting-ip', 'true-client-ip', 'x-real-ip', 'x-forwarded-for'],
    },
  },
});

export type AuthInstance = typeof auth;
