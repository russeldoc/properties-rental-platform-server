import { propertyRepo } from './property.repo.js';
import { Property } from '@rental/shared';
import { AppError } from '../../middleware/errorHandler.js';

export class PropertyService {
  async getAll(orgId: string) {
    return propertyRepo.findAll(orgId);
  }

  async getOne(orgId: string, id: string) {
    return propertyRepo.findById(orgId, id);
  }

  async create(orgId: string, createdBy: string, data: Omit<Property, 'id' | 'orgId' | 'createdAt' | 'updatedAt' | 'createdBy' | 'deletedAt'>) {
    // Business rule: Code must be uppercase and trimmed
    const normalizedCode = data.code.trim().toUpperCase();
    
    // Check for duplicate code in this workspace
    const existing = await propertyRepo.findAll(orgId).then(props => 
      props.find(p => p.code === normalizedCode)
    );
    if (existing) {
      throw new AppError('PROPERTY_CODE_EXISTS', 'A property with this code already exists in this workspace', 409);
    }

    return propertyRepo.create({
      ...data,
      code: normalizedCode,
      orgId,
      createdBy,
    });
  }

  async update(orgId: string, id: string, data: Partial<Property>) {
    return propertyRepo.update(orgId, id, data);
  }

  async delete(orgId: string, id: string) {
    return propertyRepo.softDelete(orgId, id);
  }
}

export const propertyService = new PropertyService();