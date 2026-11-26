import { Router } from 'express';
import { cashController } from './cash.controller.js';
import { validate } from '../../middleware/validate.js';
import { z } from 'zod';
import { objectIdSchema } from '@rental/shared';

const createHandoverSchema = z.object({
  paymentIds: z.array(objectIdSchema).min(1, 'At least one payment is required'),
  toAccountId: objectIdSchema,
  toOwnerId: objectIdSchema.optional(),
  note: z.string().optional(),
});

const disputeHandoverSchema = z.object({
  reason: z.string().min(1, 'Reason is required'),
});

const router = Router();

router.get('/holdings', cashController.getHoldings.bind(cashController));
router.get('/handovers', cashController.getHandovers.bind(cashController));
router.get('/handovers/:id', cashController.getOne.bind(cashController));

router.post(
  '/handovers',
  validate(createHandoverSchema),
  cashController.createHandover.bind(cashController)
);

router.post(
  '/handovers/:id/confirm',
  cashController.confirmHandover.bind(cashController)
);

router.post(
  '/handovers/:id/dispute',
  validate(disputeHandoverSchema),
  cashController.disputeHandover.bind(cashController)
);

export const cashRoutes = router;