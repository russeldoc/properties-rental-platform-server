import { cashRepo } from './cash.repo.js';
import { PaymentModel } from '../payments/payment.model.js';
import { AccountModel } from '../accounts/account.model.js';
import { TransactionModel } from '../accounts/transaction.model.js';
import { withTransaction } from '../../db/withTransaction.js';
import { AppError } from '../../middleware/errorHandler.js';

export class CashService {
  async getHoldings(orgId: string, userId?: string) {
    return cashRepo.getHoldings(orgId, userId);
  }

  async createHandover(orgId: string, userId: string, data: any) {
    // Validate all payments exist and belong to this collector
    const payments = await PaymentModel.find({
      orgId,
      _id: { $in: data.paymentIds },
      collectedBy: userId,
      cashStatus: 'with_collector',
      status: 'completed',
    }).lean();

    if (payments.length !== data.paymentIds.length) {
      throw new AppError(
        'INVALID_PAYMENTS',
        'Some payments are not available for handover or do not belong to you',
        400
      );
    }

    // Calculate total amount
    const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0);

    // Validate target account exists
    const targetAccount = await AccountModel.findOne({ orgId, _id: data.toAccountId }).lean();
    if (!targetAccount) {
      throw new AppError('ACCOUNT_NOT_FOUND', 'Target account not found', 404);
    }

    return cashRepo.createHandover({
      fromUserId: userId,
      toAccountId: data.toAccountId,
      toOwnerId: data.toOwnerId,
      amount: totalAmount,
      paymentIds: data.paymentIds,
      handedOverAt: new Date(),
      status: 'pending',
      note: data.note,
      orgId,
      createdBy: userId,
    });
  }

  async confirmHandover(orgId: string, handoverId: string, confirmedBy: string) {
    const handover = await cashRepo.findHandoverById(orgId, handoverId);

    if (handover.status !== 'pending') {
      throw new AppError('HANDOVER_NOT_PENDING', 'Handover is not in pending status', 400);
    }

    return withTransaction(async (session) => {
      // Create transfer transaction from collector's cash-in-hand to target account
      const collectorAccount = await AccountModel.findOne({
        orgId,
        holderUserId: handover.fromUserId,
        type: 'cash_in_hand',
      }).lean();

      if (!collectorAccount) {
        throw new AppError('COLLECTOR_ACCOUNT_NOT_FOUND', 'Collector account not found', 404);
      }

      // Create the transfer transaction
      await TransactionModel.create([{
        type: 'transfer',
        accountId: collectorAccount._id,
        toAccountId: handover.toAccountId,
        amount: handover.amount,
        date: new Date(),
        categoryId: null,
        propertyId: null, // TODO: could link to property if needed
        note: `Cash handover confirmed: ${handover._id}`,
        orgId,
        createdBy: confirmedBy,
      }], { session });

      // Update payments to handed_over
      await PaymentModel.updateMany(
        { orgId, _id: { $in: handover.paymentIds } },
        { 
          $set: { 
            cashStatus: 'handed_over',
            handoverId: handover._id,
          } 
        },
        { session }
      );

      // Update handover status
      const updatedHandover = await cashRepo.updateHandover(orgId, handoverId, {
        status: 'confirmed',
        confirmedBy,
        confirmedAt: new Date(),
      });

      return updatedHandover;
    });
  }

  async disputeHandover(orgId: string, handoverId: string, reason: string, disputedBy: string) {
    const handover = await cashRepo.findHandoverById(orgId, handoverId);

    if (handover.status !== 'pending') {
      throw new AppError('HANDOVER_NOT_PENDING', 'Handover is not in pending status', 400);
    }

    return cashRepo.updateHandover(orgId, handoverId, {
      status: 'disputed',
      disputeReason: reason,
    });
  }

  async getHandovers(orgId: string, filters?: { fromUserId?: string; status?: string }) {
    return cashRepo.getHandovers(orgId, filters);
  }

  async getOne(orgId: string, id: string) {
    return cashRepo.findHandoverById(orgId, id);
  }
}

export const cashService = new CashService();