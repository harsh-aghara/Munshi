import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/db';
import * as schema from '@/db/schema';

const googleClientId = process.env.GOOGLE_CLIENT_ID || '';
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET || '';

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
    usePlural: true,
  }),
  secret: process.env.BETTER_AUTH_SECRET || 'munshi-dev-secret-change-in-production-32b',
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
  socialProviders: {
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      overrideUserInfoOnSignIn: true,
    },
  },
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
