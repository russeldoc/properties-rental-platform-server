import { z } from 'zod';
import { objectIdSchema, phoneSchema } from './common.js';

export const ownerSchema = z.object({
  id: objectIdSchema.optional(),
  orgId: objectIdSchema,
  name: z.string().min(1),
  phones: z.array(phoneSchema).min(1),
  email: z.string().email().optional(),
  nidEncrypted: z.string().optional(),
  address: z.string().optional(),
  payout: z.object({
    method: z.enum(['cash', 'bank', 'bkash']),
    bankName: z.string().optional(),
    accountNo: z.string().optional(),
    bkashNo: z.string().optional(),
  }),
  isManagingOwner: z.boolean().default(false),
  notes: z.string().optional(),
  isActive: z.boolean().default(true),
});

export type Owner = z.infer<typeof ownerSchema>;
export type CreateOwnerInput = z.input<typeof ownerSchema>;