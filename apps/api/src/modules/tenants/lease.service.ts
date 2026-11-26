import { leaseRepo } from './lease.repo.js';
import { LeaseModel } from './lease.model.js';
import { UnitModel } from '../units/unit.model.js';
import { withTransaction } from '../../db/withTransaction.js';
import { AppError } from '../../middleware/errorHandler.js';

export class LeaseService {
  async getAll(orgId: string, filters?: { unitId?: string; tenantId?: string; status?: string }) {
    return leaseRepo.findAll(orgId, filters);
  }

  async getOne(orgId: string, id: string) {
    return leaseRepo.findById(orgId, id);
  }

  async create(orgId: string, createdBy: string, data: any) {
    // Business rule: Unit must be vacant
    const unit = await UnitModel.findOne({ orgId, _id: data.unitId, deletedAt: null }).lean();
    if (!unit) throw new AppError('NOT_FOUND', 'Unit not found', 404);
    if (unit.status !== 'vacant') {
      throw new AppError('UNIT_NOT_VACANT', 'Cannot create a lease for a unit that is not vacant', 409);
    }

    // Business rule: Dates must be valid
    if (new Date(data.endDate) <= new Date(data.startDate)) {
      throw new AppError('INVALID_DATES', 'End date must be after start date', 400);
    }

    // Create lease and update unit status in a transaction
    return withTransaction(async (session) => {
      const lease = await LeaseModel.create([{
        ...data,
        orgId,
        createdBy,
        status: 'active', // Auto-activate on creation
      }], { session });

      await UnitModel.findOneAndUpdate(
        { orgId, _id: data.unitId },
        { $set: { status: 'occupied', currentLeaseId: lease[0]._id } },
        { session }
      );

      return lease[0];
    });
  }

  async update(orgId: string, id: string, data: any) {
    // Only allow updating certain fields (not status via this method)
    const allowedFields = ['rent', 'serviceCharge', 'advance', 'securityDeposit', 'dueDay', 'lateFee', 'annualIncreasePercent', 'recurringCharges', 'renewalRemindDays', 'endDate'];
    const updateData: any = {};
    for (const field of allowedFields) {
      if (data[field] !== undefined) updateData[field] = data[field];
    }
    return leaseRepo.update(orgId, id, updateData);
  }

  async endLease(orgId: string, id: string, reason: string) {
    const lease = await leaseRepo.findById(orgId, id);
    if (lease.status !== 'active') {
      throw new AppError('LEASE_NOT_ACTIVE', 'Can only end an active lease', 400);
    }

    return withTransaction(async (session) => {
      // Update lease status
      const updatedLease = await LeaseModel.findOneAndUpdate(
        { orgId, _id: id },
        { $set: { status: 'ended', endedAt: new Date(), endReason: reason } },
        { new: true, session }
      ).lean();

      // Free up the unit
      await UnitModel.findOneAndUpdate(
        { orgId, _id: lease.unitId },
        { $set: { status: 'vacant', currentLeaseId: null } },
        { session }
      );

      return updatedLease;
    });
  }
}

export const leaseService = new LeaseService();