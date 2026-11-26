import { CashHandoverModel, CashHandoverDocument } from './cashHandover.model.js';
import { PaymentModel } from '../payments/payment.model.js';
import { AccountModel } from '../accounts/account.model.js';
import { AppError } from '../../middleware/errorHandler.js';

export class CashRepo {

async getHoldings(orgId: string, userId?: string) {
  const query: any = {
    orgId,
    method: 'cash',
    cashStatus: 'with_collector',
    status: 'completed',
  };

  if (userId) {
    query.collectedBy = userId;
  }

  return PaymentModel.find(query)
    .sort({ receivedAt: -1 })
    .populate({
      path: 'tenantId',
      select: 'name phones',
      match: { orgId },
    })
    .lean();
}


  async createHandover(data: Partial<CashHandoverDocument> & { orgId: string; createdBy: string }) {
    return CashHandoverModel.create(data);
  }

async findHandoverById(orgId: string, id: string) {
  const handover = await CashHandoverModel.findOne({ orgId, _id: id })
    .populate({
      path: 'toAccountId',
      select: 'name type',
      match: { orgId },
    })
    .populate({
      path: 'toOwnerId',
      select: 'name',
      match: { orgId },
    })
    .lean();

  if (!handover) {
    throw new AppError('NOT_FOUND', 'Handover not found', 404);
  }

  return handover;
}

  async updateHandover(orgId: string, id: string, updateData: Partial<CashHandoverDocument>) {
    const updated = await CashHandoverModel.findOneAndUpdate(
      { orgId, _id: id },
      { $set: updateData },
      { new: true }
    ).lean();
    if (!updated) throw new AppError('NOT_FOUND', 'Handover not found', 404);
    return updated;
  }

  async getHandovers(orgId: string, filters?: { fromUserId?: string; status?: string }) {
    const query: any = { orgId };
    if (filters?.fromUserId) query.fromUserId = filters.fromUserId;
    if (filters?.status) query.status = filters.status;
    return CashHandoverModel.find(query)
      .sort({ handedOverAt: -1 })
      .populate('toAccountId', 'name')
      .populate('toOwnerId', 'name')
      .lean();
  }
}

export const cashRepo = new CashRepo();