import { Router } from 'express';
import { payoutService } from './payout.service.js';
import { validate } from '../../middleware/validate.js';
import { z } from 'zod';
import { objectIdSchema } from '@rental/shared';

const recordPayoutSchema = z.object({
  ownerId: objectIdSchema,
  amount: z.number().int().positive(),
  method: z.enum(['cash', 'bank', 'bkash']),
  accountId: objectIdSchema,
  reference: z.string().optional(),
  period: z.string().regex(/^\d{4}-\d{2}$/, 'Period must be YYYY-MM').optional(),
  note: z.string().optional(),
});

const router = Router();

router.post('/', validate(recordPayoutSchema), async (req, res) => {
  const { orgId } = req.workspace!;
  const userId = (req as any).session?.userId || 'system';
  const payout = await payoutService.recordPayout(orgId, userId, req.body);
  res.status(201).json({ data: payout });
});

router.get('/', async (req, res) => {
  const { orgId } = req.workspace!;
  const { ownerId, period } = req.query;
  const payouts = await payoutService.getPayouts(orgId, {
    ownerId: ownerId as string,
    period: period as string,
  });
  res.json({ data: payouts });
});

export const payoutRoutes = router;