import mongoose from 'mongoose';
import { logger } from '../lib/logger.js';

const MAX_RETRIES = 3;

export async function withTransaction<T>(
  fn: (session: mongoose.ClientSession) => Promise<T>
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const session = await mongoose.startSession();
    try {
      let result: T;
      await session.withTransaction(async () => {
        result = await fn(session);
      });
      return result!;
    } catch (err) {
      lastError = err;
      if (err instanceof mongoose.mongo.MongoError && err.hasErrorLabel('TransientTransactionError')) {
        logger.warn({ attempt, err: (err as Error).message }, 'Transaction retry');
        continue;
      }
      throw err;
    } finally {
      await session.endSession();
    }
  }
  throw lastError;
}