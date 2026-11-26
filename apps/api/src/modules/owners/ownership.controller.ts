import type { Request, Response } from 'express';
import { ownershipService } from './ownership.service.js';
import { z } from 'zod';
import { objectIdSchema } from '@rental/shared';

// Zod schema for the incoming ownership array
export const setOwnershipsSchema = z.object({
  ownerships: z.array(z.object({
    ownerId: objectIdSchema,
    scope: z.enum(['building', 'floor', 'unit']),
    unitId: objectIdSchema.optional(),
    floorLabel: z.string().optional(),
    sharePercent: z.number().min(0.01).max(100),
  })).min(1, "At least one ownership is required"),
});

export class OwnershipController {
  async setPropertyOwnerships(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const { propertyId } = req.params;
    
    const validated = setOwnershipsSchema.parse(req.body);
    
    const result = await ownershipService.setPropertyOwnerships(
      orgId,
      propertyId,
      validated.ownerships
    );
    
    res.json({ data: result });
  }

  async getPropertyOwnerships(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const { propertyId } = req.params;
    
    const result = await ownershipService.getPropertyOwnerships(orgId, propertyId);
    res.json({ data: result });
  }
}

export const ownershipController = new OwnershipController();