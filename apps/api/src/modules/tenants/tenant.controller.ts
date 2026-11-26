import type { Request, Response } from 'express';
import { tenantService } from './tenant.service.js';

export class TenantController {
  async getAll(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const { search } = req.query;
    const tenants = await tenantService.getAll(orgId, search as string | undefined);
    res.json({ data: tenants });
  }

  async getOne(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const tenant = await tenantService.getOne(orgId, req.params.id);
    res.json({ data: tenant });
  }

  async create(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const createdBy = (req as any).session?.userId || 'system';
    const tenant = await tenantService.create(orgId, createdBy, req.body);
    res.status(201).json({ data: tenant });
  }

  async update(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const tenant = await tenantService.update(orgId, req.params.id, req.body);
    res.json({ data: tenant });
  }

  async delete(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    await tenantService.delete(orgId, req.params.id);
    res.status(204).send();
  }
}

export const tenantController = new TenantController();