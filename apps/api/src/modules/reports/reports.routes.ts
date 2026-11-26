import { Router } from 'express';
import { reportsService } from './reports.service.js';
import { validate } from '../../middleware/validate.js';
import { z } from 'zod';

const statementSchema = z.object({
  ownerId: z.string(),
  period: z.string().regex(/^\d{4}-\d{2}$/, 'Period must be YYYY-MM'),
});

const router = Router();

router.get('/dues-aging', async (req, res) => {
  const { orgId } = req.workspace!;
  const { propertyId } = req.query;
  const data = await reportsService.getDuesAging(orgId, { propertyId: propertyId as string });
  res.json({ data });
});

router.get(
  '/owner-statement', 
  validate(statementSchema, 'query'), 
  async (req, res) => {
    const { orgId } = req.workspace!;
    // Because of the validate middleware, req.query is now typed and safe
    const { ownerId, period } = req.query as { ownerId: string; period: string };
    const statement = await reportsService.getOwnerStatement(orgId, ownerId, period);
    res.json({ data: statement });
  }
);

export const reportsRoutes = router;