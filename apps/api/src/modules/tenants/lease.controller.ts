import type { Request, Response } from 'express';
import { leaseService } from './lease.service.js';
import { z } from 'zod';
import { objectIdSchema } from '@rental/shared';

const endLeaseSchema = z.object({
  reason: z.string().min(1, 'Reason is required'),
});

export class LeaseController {
  async getAll(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const { unitId, tenantId, status } = req.query;
    const leases = await leaseService.getAll(orgId, {
      unitId: unitId as string,
      tenantId: tenantId as string,
      status: status as string,
    });
    res.json({ data: leases });
  }

  async getOne(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const lease = await leaseService.getOne(orgId, req.params.id);
    res.json({ data: lease });
  }

  async create(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const createdBy = (req as any).session?.userId || 'system';
    const lease = await leaseService.create(orgId, createdBy, req.body);
    res.status(201).json({ data: lease });
  }

  async update(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const lease = await leaseService.update(orgId, req.params.id, req.body);
    res.json({ data: lease });
  }

  async endLease(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const validated = endLeaseSchema.parse(req.body);
    const lease = await leaseService.endLease(orgId, req.params.id, validated.reason);
    res.json({ data: lease });
  }
}

export const leaseController = new LeaseController();