
import { betterAuth } from 'better-auth';
import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { organization, admin } from 'better-auth/plugins';
import { MongoClient } from 'mongodb';
import { getEnv } from '../config/env.js';
import { logger } from '../lib/logger.js';

let _auth: ReturnType<typeof betterAuth> | null = null;
let authMongoClient: MongoClient | null = null;

export async function connectAuthDatabase(): Promise<void> {
  if (_auth) return;

  const env = getEnv();

  try {
    // Create a separate MongoDB 7 client for Better Auth
    authMongoClient = new MongoClient(env.MONGODB_URI);

    await authMongoClient.connect();

    const db = authMongoClient.db();

    logger.info('Initializing Better Auth with its own MongoDB client...');

    _auth = betterAuth({
      database: mongodbAdapter(db, {
        client: authMongoClient,
      }),

      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
      trustedOrigins: env.TRUSTED_ORIGINS,

      emailAndPassword: {
        enabled: true,
        requireEmailVerification: false,
      },

      plugins: [
        organization({
          allowUserToCreateOrganization: true,
          creatorRole: 'admin',
        }),
        admin(),
      ],

      session: {
        cookieCache: {
          enabled: true,
          maxAge: 5 * 60,
        },
      },
    });

    logger.info('Better Auth initialized successfully');
  } catch (error) {
    logger.error({ error }, 'Failed to initialize Better Auth');

    if (authMongoClient) {
      await authMongoClient.close().catch(() => {});
      authMongoClient = null;
    }

    throw error;
  }
}

export function getAuth() {
  if (!_auth) {
    throw new Error(
      'Better Auth is not initialized. Call connectAuthDatabase() first.'
    );
  }

  return _auth;
}

export async function disconnectAuthDatabase(): Promise<void> {
  if (authMongoClient) {
    await authMongoClient.close();
    authMongoClient = null;
    _auth = null;

    logger.info('Better Auth MongoDB disconnected');
  }
}
