import { Router } from 'express';
import { paymentController } from './payment.controller.js';
import { validate } from '../../middleware/validate.js';
import { idempotencyMiddleware } from '../../middleware/idempotency.js';
import { z } from 'zod';
import { objectIdSchema } from '@rental/shared';

const collectPaymentSchema = z.object({
  tenantId: objectIdSchema,
  amount: z.number().int().positive(),
  method: z.enum(['cash', 'bkash', 'nagad', 'rocket', 'bank', 'cheque']),
  reference: z.string().optional(),
  proofDocId: z.string().optional(),
  accountId: objectIdSchema.optional(),
});

const reversePaymentSchema = z.object({
  reason: z.string().min(1, 'Reason is required'),
});

const router = Router();

router.post(
  '/collect',
  idempotencyMiddleware,
  validate(collectPaymentSchema),
  paymentController.collect.bind(paymentController)
);

router.post(
  '/:id/reverse',
  validate(reversePaymentSchema),
  paymentController.reverse.bind(paymentController)
);

router.get('/', paymentController.getAll.bind(paymentController));
router.get('/:id', paymentController.getOne.bind(paymentController));

export const paymentRoutes = router;