import { z } from 'zod';
import { objectIdSchema, takaSchema } from './common.js';
import { PAYMENT_METHODS, PAYMENT_STATUSES, CASH_STATUSES } from '../constants/index.js';

export const paymentSchema = z.object({
  id: objectIdSchema.optional(),
  orgId: objectIdSchema,
  propertyId: objectIdSchema,
  unitId: objectIdSchema,
  tenantId: objectIdSchema,
  receiptNo: z.string(),
  method: z.enum(PAYMENT_METHODS),
  amount: takaSchema,
  receivedAt: z.coerce.date(),
  collectedBy: objectIdSchema,
  reference: z.string().optional(),
  accountId: objectIdSchema,
  cashStatus: z.enum(CASH_STATUSES).optional(),
  handoverId: objectIdSchema.optional(),
  allocations: z.array(
    z.object({
      invoiceId: objectIdSchema,
      amount: takaSchema,
    })
  ),
  credit: takaSchema.default(0),
  shares: z.array(
    z.object({
      ownerId: objectIdSchema,
      sharePercent: z.number().min(0).max(100),
    })
  ),
  status: z.enum(PAYMENT_STATUSES).default('completed'),
});

export type Payment = z.infer<typeof paymentSchema>;

export const collectPaymentInputSchema = z.object({
  tenantId: objectIdSchema,
  amount: takaSchema,
  method: z.enum(PAYMENT_METHODS),
  reference: z.string().optional(),
  invoiceIds: z.array(objectIdSchema).optional(),
  idempotencyKey: z.string().min(1),
});

export type CollectPaymentInput = z.infer<typeof collectPaymentInputSchema>;