import { OwnerPayoutModel } from './ownerPayout.model.js';
import { TransactionModel } from './transaction.model.js';
import { CategoryModel } from './category.model.js';
import { AccountModel } from './account.model.js';
import { withTransaction } from '../../db/withTransaction.js';
import { AppError } from '../../middleware/errorHandler.js';

export class PayoutService {
  async recordPayout(orgId: string, userId: string, data: any) {
    // Validate source account
    const account = await AccountModel.findOne({ orgId, _id: data.accountId }).lean();
    if (!account) throw new AppError('ACCOUNT_NOT_FOUND', 'Source account not found', 400);

    // Find the "Owner Payout" category
    const payoutCategory = await CategoryModel.findOne({ orgId, name: 'Owner Payout', type: 'expense' }).lean();
    if (!payoutCategory) throw new AppError('CATEGORY_NOT_FOUND', 'Owner Payout category not found. Please seed categories first.', 400);

    return withTransaction(async (session) => {
      // 1. Create the payout record
      const payout = await OwnerPayoutModel.create([{
        ownerId: data.ownerId,
        amount: data.amount,
        method: data.method,
        accountId: data.accountId,
        reference: data.reference,
        period: data.period,
        note: data.note,
        orgId,
        createdBy: userId,
      }], { session });

      // 2. Create the corresponding expense transaction
      await TransactionModel.create([{
        type: 'expense',
        accountId: data.accountId,
        categoryId: payoutCategory._id,
        amount: data.amount,
        date: new Date(),
        shares: [{ ownerId: data.ownerId, sharePercent: 100 }],
        vendor: data.method,
        note: data.note || `Payout to owner for period ${data.period || 'N/A'}`,
        orgId,
        createdBy: userId,
      }], { session });

      return payout[0];
    });
  }

  async getPayouts(orgId: string, filters?: { ownerId?: string; period?: string }) {
    const query: any = { orgId };
    if (filters?.ownerId) query.ownerId = filters.ownerId;
    if (filters?.period) query.period = filters.period;
    
    return OwnerPayoutModel.find(query)
      .sort({ paidAt: -1 })
      .populate('ownerId', 'name')
      .populate('accountId', 'name')
      .lean();
  }
}

export const payoutService = new PayoutService();