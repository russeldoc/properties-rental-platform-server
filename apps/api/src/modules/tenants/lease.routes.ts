import { Router } from 'express';
import { leaseController } from './lease.controller.js';
import { validate } from '../../middleware/validate.js';
import { z } from 'zod';
import { objectIdSchema } from '@rental/shared';

const createLeaseSchema = z.object({
  propertyId: objectIdSchema,
  unitId: objectIdSchema,
  tenantId: objectIdSchema,
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  rent: z.number().int().nonnegative(),
  serviceCharge: z.number().int().nonnegative().default(0),
  advance: z.number().int().nonnegative().default(0),
  securityDeposit: z.number().int().nonnegative().default(0),
  dueDay: z.number().int().min(1).max(28),
  lateFee: z.object({
    mode: z.enum(['none', 'flat', 'percent']).default('none'),
    value: z.number().nonnegative().default(0),
    graceDays: z.number().int().nonnegative().default(0),
  }).default({}),
  annualIncreasePercent: z.number().nonnegative().default(0),
  recurringCharges: z.array(z.object({
    billTypeId: z.string(),
    description: z.string(),
    amount: z.number().int().nonnegative(),
  })).default([]),
  renewalRemindDays: z.number().int().nonnegative().default(30),
});

const endLeaseSchema = z.object({
  reason: z.string().min(1, 'Reason is required'),
});

const router = Router();

router.get('/', leaseController.getAll.bind(leaseController));
router.get('/:id', leaseController.getOne.bind(leaseController));
router.post('/', validate(createLeaseSchema), leaseController.create.bind(leaseController));
router.patch('/:id', leaseController.update.bind(leaseController));
router.post('/:id/end', validate(endLeaseSchema), leaseController.endLease.bind(leaseController));

export const leaseRoutes = router;