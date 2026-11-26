
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './db/connection.js';
import {
  connectAuthDatabase,
  disconnectAuthDatabase,
} from './auth/auth.js';
import { getEnv } from './config/env.js';
import { logger } from './lib/logger.js';

async function main() {
  const env = getEnv();

  // Connect Mongoose
  await connectDatabase();

  // Connect Better Auth
  await connectAuthDatabase();

  // Initialize Express after both connections are ready
  const app = createApp();

  const server = app.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV },
      'API server started'
    );
  });

  // Graceful shutdown
  const shutdown = async () => {
    logger.info('Shutting down API server...');

    server.close(async () => {
      await disconnectAuthDatabase();
      await disconnectDatabase();

      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  logger.error({ err }, 'Failed to start server');
  process.exit(1);
});
