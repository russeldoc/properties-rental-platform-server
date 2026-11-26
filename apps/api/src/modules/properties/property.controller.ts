import type { Request, Response } from 'express';
import { propertyService } from './property.service.js';
import { validate } from '../../middleware/validate.js';
import { propertySchema } from '@rental/shared';

export class PropertyController {
  async getAll(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const properties = await propertyService.getAll(orgId);
    res.json({ data: properties });
  }

  async getOne(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const property = await propertyService.getOne(orgId, req.params.id);
    res.json({ data: property });
  }

  async create(req: Request, res: Response) {
    const { orgId, userId } = req.workspace!; // Note: we'll add userId to workspace context later from session
    // For now, fallback to session user ID if available, or a placeholder
    const createdBy = (req as any).session?.userId || 'system'; 
    
    const validatedData = req.body;
    const property = await propertyService.create(orgId, createdBy, validatedData);
    res.status(201).json({ data: property });
  }

  async update(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const property = await propertyService.update(orgId, req.params.id, req.body);
    res.json({ data: property });
  }

  async delete(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    await propertyService.delete(orgId, req.params.id);
    res.status(204).send();
  }
}

export const propertyController = new PropertyController();