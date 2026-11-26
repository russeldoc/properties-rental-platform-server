import { TenantModel, TenantDocument } from './tenant.model.js';
import { AppError } from '../../middleware/errorHandler.js';

export class TenantRepo {
  async findAll(orgId: string, search?: string) {
    const query: any = { orgId };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phones: { $regex: search.replace(/\D/g, '') } },
      ];
    }
    return TenantModel.find(query).sort({ createdAt: -1 }).lean();
  }

  async findById(orgId: string, id: string) {
    const tenant = await TenantModel.findOne({ orgId, _id: id }).lean();
    if (!tenant) throw new AppError('NOT_FOUND', 'Tenant not found', 404);
    return tenant;
  }

  async create(data: Partial<TenantDocument> & { orgId: string; createdBy: string }) {
    return TenantModel.create(data);
  }

  async update(orgId: string, id: string, updateData: Partial<TenantDocument>) {
    const updated = await TenantModel.findOneAndUpdate(
      { orgId, _id: id },
      { $set: updateData },
      { new: true, runValidators: true }
    ).lean();
    if (!updated) throw new AppError('NOT_FOUND', 'Tenant not found', 404);
    return updated;
  }

  async softDelete(orgId: string, id: string) {
    return TenantModel.findOneAndUpdate(
      { orgId, _id: id },
      { $set: { deletedAt: new Date() } },
      { new: true }
    ).lean();
  }
}

export const tenantRepo = new TenantRepo();