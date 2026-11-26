import type { Request, Response } from 'express';
import { AccountModel } from './account.model.js';
import { AppError } from '../../middleware/errorHandler.js';

export class AccountController {
  async getAll(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const accounts = await AccountModel.find({ orgId, isActive: true }).sort({ name: 1 }).lean();
    res.json({ data: accounts });
  }

  async getOne(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const account = await AccountModel.findOne({ orgId, _id: req.params.id }).lean();
    if (!account) throw new AppError('NOT_FOUND', 'Account not found', 404);
    res.json({ data: account });
  }

  async create(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const createdBy = (req as any).session?.userId || 'system';
    
    const account = await AccountModel.create({
      ...req.body,
      orgId,
      createdBy,
    });
    
    res.status(201).json({ data: account });
  }

  async update(req: Request, res: Response) {
    const { orgId } = req.workspace!;
    const account = await AccountModel.findOneAndUpdate(
      { orgId, _id: req.params.id },
      { $set: req.body },
      { new: true, runValidators: true }
    ).lean();
    
    if (!account) throw new AppError('NOT_FOUND', 'Account not found', 404);
    res.json({ data: account });
  }
}

export const accountController = new AccountController();