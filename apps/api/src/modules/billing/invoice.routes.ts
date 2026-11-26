import { Router } from 'express';
import { invoiceService } from './invoice.service.js';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';
import { objectIdSchema } from '@rental/shared';

const createInvoiceSchema = z.object({
  leaseId: objectIdSchema,
  period: z.string().regex(/^\d{4}-\d{2}$/, 'Period must be YYYY-MM'),
  dueDate: z.coerce.date(),
  ownerId: objectIdSchema,
  lines: z.array(z.object({
    billTypeId: objectIdSchema,
    description: z.string(),
    qty: z.number().nonnegative().default(1),
    unitPrice: z.number().nonnegative(),
    amount: z.number().int().nonnegative(),
  })).min(1, 'At least one line is required'),
  discount: z.number().int().nonnegative().default(0),
  lateFee: z.number().int().nonnegative().default(0),
});

const voidInvoiceSchema = z.object({
  reason: z.string().min(1, 'Reason is required'),
});

const router = Router();

router.get('/', async (req, res) => {
  const { orgId } = req.workspace!;
  const { tenantId, status, period } = req.query;
  const invoices = await invoiceService.getAll(orgId, {
    tenantId: tenantId as string,
    status: status as string,
    period: period as string,
  });
  res.json({ data: invoices });
});

router.get('/:id', async (req, res) => {
  const { orgId } = req.workspace!;
  const invoice = await invoiceService.getOne(orgId, req.params.id);
  res.json({ data: invoice });
});

router.post('/', validate(createInvoiceSchema), async (req, res) => {
  const { orgId } = req.workspace!;
  const createdBy = (req as any).session?.userId || 'system';
  const invoice = await invoiceService.createManual(orgId, createdBy, req.body);
  res.status(201).json({ data: invoice });
});

router.post('/:id/void', validate(voidInvoiceSchema), async (req, res) => {
  const { orgId } = req.workspace!;
  const invoice = await invoiceService.voidInvoice(orgId, req.params.id, req.body.reason);
  res.json({ data: invoice });
});

export const invoiceRoutes = router;