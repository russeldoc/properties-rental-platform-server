import { PropertyModel, PropertyDocument } from './property.model.js';
import { AppError } from '../../middleware/errorHandler.js';

export class PropertyRepo {
  async findAll(orgId: string) {
    return PropertyModel.find({ orgId }).sort({ createdAt: -1 }).lean();
  }

  async findById(orgId: string, id: string) {
    const property = await PropertyModel.findOne({ orgId, _id: id }).lean();
    if (!property) {
      throw new AppError('NOT_FOUND', 'Property not found', 404);
    }
    return property;
  }

  async create(data: Partial<PropertyDocument> & { orgId: string; createdBy: string }) {
    return PropertyModel.create(data);
  }

  async update(orgId: string, id: string, updateData: Partial<PropertyDocument>) {
    const updated = await PropertyModel.findOneAndUpdate(
      { orgId, _id: id },
      { $set: updateData },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      throw new AppError('NOT_FOUND', 'Property not found', 404);
    }
    return updated;
  }

  async softDelete(orgId: string, id: string) {
    const result = await PropertyModel.findOneAndUpdate(
      { orgId, _id: id },
      { $set: { deletedAt: new Date() } },
      { new: true }
    ).lean();

    if (!result) {
      throw new AppError('NOT_FOUND', 'Property not found', 404);
    }
    return result;
  }
}

export const propertyRepo = new PropertyRepo();