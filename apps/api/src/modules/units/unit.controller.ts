import type { Request, Response } from 'express';
import { unitService } from './unit.service.js';

export class UnitController {
  async getAll(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const { propertyId } = req.query;
    const units = await unitService.getAll(orgId, propertyId as string | undefined);
    res.json({ data: units });
  }

  async getOne(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const unit = await unitService.getOne(orgId, req.params.id);
    res.json({ data: unit });
  }

  async create(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const createdBy = (req as any).session?.userId || 'system';
    
    const validatedData = req.body;
    const unit = await unitService.create(orgId, createdBy, validatedData);
    res.status(201).json({ data: unit });
  }

  async update(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const unit = await unitService.update(orgId, req.params.id, req.body);
    res.json({ data: unit });
  }

  async delete(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    await unitService.delete(orgId, req.params.id);
    res.status(204).send();
  }
}

export const unitController = new UnitController();