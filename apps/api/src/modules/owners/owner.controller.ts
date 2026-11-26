import type { Request, Response } from 'express';
import { ownerService } from './owner.service.js';

export class OwnerController {
  async getAll(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const owners = await ownerService.getAll(orgId);
    res.json({ data: owners });
  }

  async getOne(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const owner = await ownerService.getOne(orgId, req.params.id);
    res.json({ data: owner });
  }

  async create(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const createdBy = (req as any).session?.userId || 'system';
    
    const owner = await ownerService.create(orgId, createdBy, req.body);
    res.status(201).json({ data: owner });
  }

  async update(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const owner = await ownerService.update(orgId, req.params.id, req.body);
    res.json({ data: owner });
  }

  async delete(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    await ownerService.delete(orgId, req.params.id);
    res.status(204).send();
  }
}

export const ownerController = new OwnerController();