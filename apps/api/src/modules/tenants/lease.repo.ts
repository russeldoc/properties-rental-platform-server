import { LeaseModel, LeaseDocument } from './lease.model.js';
import { AppError } from '../../middleware/errorHandler.js';

export class LeaseRepo {
  async findAll(orgId: string, filters?: { unitId?: string; tenantId?: string; status?: string }) {
    const query: any = { orgId };
    if (filters?.unitId) query.unitId = filters.unitId;
    if (filters?.tenantId) query.tenantId = filters.tenantId;
    if (filters?.status) query.status = filters.status;
    return LeaseModel.find(query).sort({ startDate: -1 }).lean();
  }

  async findById(orgId: string, id: string) {
    const lease = await LeaseModel.findOne({ orgId, _id: id }).lean();
    if (!lease) throw new AppError('NOT_FOUND', 'Lease not found', 404);
    return lease;
  }

  async create(data: Partial<LeaseDocument> & { orgId: string; createdBy: string }) {
    return LeaseModel.create(data);
  }

  async update(orgId: string, id: string, updateData: Partial<LeaseDocument>) {
    const updated = await LeaseModel.findOneAndUpdate(
      { orgId, _id: id },
      { $set: updateData },
      { new: true, runValidators: true }
    ).lean();
    if (!updated) throw new AppError('NOT_FOUND', 'Lease not found', 404);
    return updated;
  }
}

export const leaseRepo = new LeaseRepo();