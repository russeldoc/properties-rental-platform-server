import { unitRepo } from './unit.repo.js';
import { Unit } from '@rental/shared';
import { AppError } from '../../middleware/errorHandler.js';
import { UnitModel } from './unit.model.js';

export class UnitService {
  async getAll(orgId: string, propertyId?: string) {
    return unitRepo.findAll(orgId, propertyId);
  }

  async getOne(orgId: string, id: string) {
    return unitRepo.findById(orgId, id);
  }

  async create(orgId: string, createdBy: string, data: Omit<Unit, 'id' | 'orgId' | 'createdAt' | 'updatedAt' | 'createdBy' | 'deletedAt'>) {
    // Business rule: Check for duplicate unit number in the same property
    const existing = await UnitModel.findOne({ 
      orgId, 
      propertyId: data.propertyId, 
      unitNo: data.unitNo,
      deletedAt: null 
    }).lean();

    if (existing) {
      throw new AppError('UNIT_EXISTS', 'A unit with this number already exists in this property', 409);
    }

    const newUnit = await unitRepo.create({
      ...data,
      orgId,
      createdBy,
    });

    // TODO: In a real implementation, we would trigger a workspace billing check here
    // to see if this new unit pushes the count over the free limit of 2.
    
    return newUnit;
  }

  async update(orgId: string, id: string, data: Partial<Unit>) {
    return unitRepo.update(orgId, id, data);
  }

  async delete(orgId: string, id: string) {
    // Business rule: Cannot delete an occupied unit
    const unit = await unitRepo.findById(orgId, id);
    if (unit.status === 'occupied') {
      throw new AppError('UNIT_OCCUPIED', 'Cannot delete a unit that is currently occupied. End the lease first.', 409);
    }
    return unitRepo.softDelete(orgId, id);
  }
}

export const unitService = new UnitService();