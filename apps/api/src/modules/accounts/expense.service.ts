import { TransactionModel } from './transaction.model.js';
import { CategoryModel } from './category.model.js';
import { OwnershipModel } from '../owners/ownership.model.js';
import { AccountModel } from './account.model.js';
import { withTransaction } from '../../db/withTransaction.js';
import { splitByWeights } from '@rental/shared';
import { AppError } from '../../middleware/errorHandler.js';

export class ExpenseService {
  async recordExpense(orgId: string, userId: string, data: any) {
    // Validate category
    const category = await CategoryModel.findOne({ orgId, _id: data.categoryId, type: 'expense' }).lean();
    if (!category) throw new AppError('INVALID_CATEGORY', 'Expense category not found', 400);

    // Validate account
    const account = await AccountModel.findOne({ orgId, _id: data.accountId }).lean();
    if (!account) throw new AppError('ACCOUNT_NOT_FOUND', 'Account not found', 400);

    let shares: { ownerId: string; sharePercent: number }[] = [];

    if (data.expenseType === 'building_wide' && data.propertyId) {
      // Calculate units owned by each owner in this property
      const ownerships = await OwnershipModel.find({
        orgId,
        propertyId: data.propertyId,
        effectiveTo: null, // active only
      }).lean();

      if (ownerships.length === 0) {
        throw new AppError('NO_OWNERS', 'Cannot split building-wide expense: no active ownerships found for this property', 400);
      }

      // Aggregate weights: sum of (sharePercent / 100) per owner
      const ownerWeights = new Map<string, number>();
      for (const own of ownerships) {
        const currentWeight = ownerWeights.get(own.ownerId.toString()) || 0;
        // sharePercent is 0-100, so dividing by 100 gives fractional units (e.g., 50% = 0.5 units)
        ownerWeights.set(own.ownerId.toString(), currentWeight + (own.sharePercent / 100));
      }

      const weightsArray = Array.from(ownerWeights.entries()).map(([ownerId, weight]) => ({
        key: ownerId,
        weight,
      }));

      // Use the pure function from packages/shared to split the amount
      const splitResult = splitByWeights(data.amount, weightsArray);
      
      shares = splitResult.map((r) => ({
        ownerId: r.key,
        sharePercent: (r.amount / data.amount) * 100, // Store the effective percentage for the transaction record
      }));
    } else if (data.expenseType === 'specific_owner' && data.ownerId) {
      shares = [{ ownerId: data.ownerId, sharePercent: 100 }];
    } else if (data.expenseType === 'specific_unit' && data.unitId) {
      // Find the owner of this specific unit
      const unitOwnership = await OwnershipModel.findOne({
        orgId,
        unitId: data.unitId,
        scope: 'unit',
        effectiveTo: null,
      }).lean();

      if (unitOwnership) {
        shares = [{ ownerId: unitOwnership.ownerId.toString(), sharePercent: 100 }];
      } else {
        throw new AppError('NO_UNIT_OWNER', 'Cannot record unit expense: no owner assigned to this unit', 400);
      }
    } else {
      throw new AppError('INVALID_EXPENSE_TYPE', 'Must specify expenseType and relevant IDs', 400);
    }

    return withTransaction(async (session) => {
      const transaction = await TransactionModel.create([{
        type: 'expense',
        accountId: data.accountId,
        categoryId: data.categoryId,
        amount: data.amount,
        date: new Date(data.date || Date.now()),
        propertyId: data.propertyId || null,
        shares,
        vendor: data.vendor || null,
        note: data.note || '',
        attachmentIds: data.attachmentIds || [],
        orgId,
        createdBy: userId,
      }], { session });

      return transaction[0];
    });
  }

  async getExpenses(orgId: string, filters?: { propertyId?: string; categoryId?: string; from?: string; to?: string }) {
    const query: any = { orgId, type: 'expense' };
    if (filters?.propertyId) query.propertyId = filters.propertyId;
    if (filters?.categoryId) query.categoryId = filters.categoryId;
    if (filters?.from || filters?.to) {
      query.date = {};
      if (filters.from) query.date.$gte = new Date(filters.from);
      if (filters.to) query.date.$lte = new Date(filters.to);
    }
    return TransactionModel.find(query)
      .sort({ date: -1 })
      .populate('categoryId', 'name')
      .populate('accountId', 'name')
      .lean();
  }
}

export const expenseService = new ExpenseService();