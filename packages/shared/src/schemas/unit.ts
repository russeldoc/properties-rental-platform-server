import { z } from 'zod';
import { objectIdSchema, takaSchema } from './common.js';
import { UNIT_STATUSES, UNIT_TYPES } from '../constants/statuses.js';

export const unitSchema = z.object({
  id: objectIdSchema.optional(),
  orgId: objectIdSchema,
  propertyId: objectIdSchema,
  floorLabel: z.string().min(1),
  unitNo: z.string().min(1),
  type: z.enum(UNIT_TYPES),
  areaSqft: z.number().optional(),
  bedrooms: z.number().int().optional(),
  bathrooms: z.number().int().optional(),
  baseRent: takaSchema.default(0),
  serviceCharge: takaSchema.default(0),
  status: z.enum(UNIT_STATUSES).default('vacant'),
  currentLeaseId: objectIdSchema.optional(),
});

export type Unit = z.infer<typeof unitSchema>;