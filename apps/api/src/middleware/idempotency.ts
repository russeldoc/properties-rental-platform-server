import type { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import crypto from 'node:crypto';

const idempotencyKeySchema = new mongoose.Schema({
  orgId: { type: String, required: true },
  key: { type: String, required: true },
  requestHash: { type: String, required: true },
  response: { type: mongoose.Schema.Types.Mixed },
  statusCode: Number,
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 }, // 24 hours
});

idempotencyKeySchema.index({ orgId: 1, key: 1 }, { unique: true });

export const IdempotencyKeyModel = mongoose.model('IdempotencyKey', idempotencyKeySchema);

export function idempotencyMiddleware(req: Request, res: Response, next: NextFunction) {
  const idempotencyKey = req.headers['idempotency-key'];
  if (!idempotencyKey || typeof idempotencyKey !== 'string') {
    return res.status(400).json({
      error: { code: 'MISSING_IDEMPOTENCY_KEY', message: 'Idempotency-Key header is required' },
    });
  }

  const { orgId } = req.workspace!;
  const requestHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(req.body))
    .digest('hex');

  // Store on request for later use
  (req as any).idempotency = {
    key: idempotencyKey,
    orgId,
    requestHash,
  };

  next();
}

export async function checkIdempotency(req: Request): Promise<{
  exists: boolean;
  response?: any;
  statusCode?: number;
} | null> {
  const { key, orgId, requestHash } = (req as any).idempotency;
  
  const existing = await IdempotencyKeyModel.findOne({ orgId, key }).lean();
  
  if (existing) {
    if (existing.requestHash !== requestHash) {
      return null; // Different request, reject
    }
    return { exists: true, response: existing.response, statusCode: existing.statusCode };
  }
  
  return { exists: false };
}

export async function storeIdempotencyResult(
  req: Request,
  response: any,
  statusCode: number
) {
  const { key, orgId, requestHash } = (req as any).idempotency;
  
  await IdempotencyKeyModel.create({
    orgId,
    key,
    requestHash,
    response,
    statusCode,
  });
}