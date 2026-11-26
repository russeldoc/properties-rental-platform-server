import { UnitModel, UnitDocument } from './unit.model.js';
import { AppError } from '../../middleware/errorHandler.js';

export class UnitRepo {
  async findAll(orgId: string, propertyId?: string) {
    const query: any = { orgId };
    if (propertyId) query.propertyId = propertyId;
    return UnitModel.find(query).sort({ floorLabel: 1, unitNo: 1 }).lean();
  }

  async findById(orgId: string, id: string) {
    const unit = await UnitModel.findOne({ orgId, _id: id }).lean();
    if (!unit) {
      throw new AppError('NOT_FOUND', 'Unit not found', 404);
    }
    return unit;
  }

  async create(data: Partial<UnitDocument> & { orgId: string; createdBy: string }) {
    return UnitModel.create(data);
  }

  async update(orgId: string, id: string, updateData: Partial<UnitDocument>) {
    const updated = await UnitModel.findOneAndUpdate(
      { orgId, _id: id },
      { $set: updateData },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      throw new AppError('NOT_FOUND', 'Unit not found', 404);
    }
    return updated;
  }

  async softDelete(orgId: string, id: string) {
    const result = await UnitModel.findOneAndUpdate(
      { orgId, _id: id },
      { $set: { deletedAt: new Date() } },
      { new: true }
    ).lean();

    if (!result) {
      throw new AppError('NOT_FOUND', 'Unit not found', 404);
    }
    return result;
  }
}

export const unitRepo = new UnitRepo();