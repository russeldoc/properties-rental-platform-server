import type { Request, Response } from 'express';
import { cashService } from './cash.service.js';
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

export class CashController {
  async getHoldings(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const { userId } = req.query;
    const holdings = await cashService.getHoldings(orgId, userId as string);
    res.json({ data: holdings });
  }

  async createHandover(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const userId = (req as any).session?.userId;
    const handover = await cashService.createHandover(orgId, userId, req.body);
    res.status(201).json({ data: handover });
  }

  async confirmHandover(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const confirmedBy = (req as any).session?.userId;
    const handover = await cashService.confirmHandover(orgId, req.params.id, confirmedBy);
    res.json({ data: handover });
  }

  async disputeHandover(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const disputedBy = (req as any).session?.userId;
    const handover = await cashService.disputeHandover(orgId, req.params.id, req.body.reason, disputedBy);
    res.json({ data: handover });
  }

  async getHandovers(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const { fromUserId, status } = req.query;
    const handovers = await cashService.getHandovers(orgId, {
      fromUserId: fromUserId as string,
      status: status as string,
    });
    res.json({ data: handovers });
  }

  async getOne(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const handover = await cashService.getOne(orgId, req.params.id);
    res.json({ data: handover });
  }
}

export const cashController = new CashController();