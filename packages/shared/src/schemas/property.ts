import { z } from 'zod';
import { objectIdSchema } from './common.js';

export const propertySchema = z.object({
  id: objectIdSchema.optional(),
  orgId: objectIdSchema,
  name: z.string().min(1),
  code: z.string().min(1),
  type: z.enum(['residential', 'commercial', 'mixed']),
  address: z.object({
    line: z.string().optional(),
    division: z.string().optional(),
    district: z.string().optional(),
    upazila: z.string().optional(),
    postcode: z.string().optional(),
  }),
  floors: z.array(
    z.object({
      label: z.string(),
      order: z.number().int(),
    })
  ),
  ownershipMode: z.enum(['building_share', 'by_unit']).default('by_unit'),
  notes: z.string().optional(),
  isActive: z.boolean().default(true),
});

export type Property = z.infer<typeof propertySchema>;