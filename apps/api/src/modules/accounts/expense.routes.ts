import { Router } from 'express';
import { expenseService } from './expense.service.js';
import { validate } from '../../middleware/validate.js';
import { z } from 'zod';
import { objectIdSchema } from '@rental/shared';

const recordExpenseSchema = z.object({
  accountId: objectIdSchema,
  categoryId: objectIdSchema,
  amount: z.number().int().positive(),
  date: z.coerce.date().optional(),
  propertyId: objectIdSchema.optional(),
  expenseType: z.enum(['building_wide', 'specific_owner', 'specific_unit']),
  ownerId: objectIdSchema.optional(),
  unitId: objectIdSchema.optional(),
  vendor: z.string().optional(),
  note: z.string().optional(),
  attachmentIds: z.array(z.string()).optional(),
}).refine((data) => {
  if (data.expenseType === 'specific_owner' && !data.ownerId) return false;
  if (data.expenseType === 'specific_unit' && !data.unitId) return false;
  return true;
}, { message: "ownerId or unitId required for specific expense types" });

const router = Router();

router.post('/', validate(recordExpenseSchema), async (req, res) => {
  const { orgId } = req.workspace!;
  const userId = (req as any).session?.userId || 'system';
  const expense = await expenseService.recordExpense(orgId, userId, req.body);
  res.status(201).json({ data: expense });
});

router.get('/', async (req, res) => {
  const { orgId } = req.workspace!;
  const { propertyId, categoryId, from, to } = req.query;
  const expenses = await expenseService.getExpenses(orgId, {
    propertyId: propertyId as string,
    categoryId: categoryId as string,
    from: from as string,
    to: to as string,
  });
  res.json({ data: expenses });
});

export const expenseRoutes = router;