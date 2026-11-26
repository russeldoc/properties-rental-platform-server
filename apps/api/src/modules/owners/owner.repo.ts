import { OwnerModel, OwnerDocument } from './owner.model.js';
import { AppError } from '../../middleware/errorHandler.js';

export class OwnerRepo {
  async findAll(orgId: string) {
    return OwnerModel.find({ orgId }).sort({ createdAt: -1 }).lean();
  }

  async findById(orgId: string, id: string) {
    const owner = await OwnerModel.findOne({ orgId, _id: id }).lean();
    if (!owner) throw new AppError('NOT_FOUND', 'Owner not found', 404);
    return owner;
  }

  async create(data: Partial<OwnerDocument> & { orgId: string; createdBy: string }) {
    return OwnerModel.create(data);
  }

  async update(orgId: string, id: string, updateData: Partial<OwnerDocument>) {
    const updated = await OwnerModel.findOneAndUpdate(
      { orgId, _id: id },
      { $set: updateData },
      { new: true, runValidators: true }
    ).lean();
    if (!updated) throw new AppError('NOT_FOUND', 'Owner not found', 404);
    return updated;
  }

  async softDelete(orgId: string, id: string) {
    return OwnerModel.findOneAndUpdate(
      { orgId, _id: id },
      { $set: { deletedAt: new Date() } },
      { new: true }
    ).lean();
  }
}

export const ownerRepo = new OwnerRepo();