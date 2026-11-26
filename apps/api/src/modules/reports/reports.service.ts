import mongoose from 'mongoose';
import { InvoiceModel } from '../billing/invoice.model.js';
import { PaymentModel } from '../payments/payment.model.js';

export class ReportsService {
  // ... (getDuesAging remains the same) ...

  async getOwnerStatement(orgId: string, ownerId: string, period: string) {
    // Convert the string ownerId to a MongoDB ObjectId for accurate matching
    const ownerObjectId = new mongoose.Types.ObjectId(ownerId);
    const startOfMonth = new Date(`${period}-01T00:00:00.000Z`);
    const endOfMonth = new Date(`${period}-31T23:59:59.999Z`);

    // 1. Share of Rent Billed (from invoices issued this month)
    const billedAgg = await InvoiceModel.aggregate([
      { $match: { orgId, issueDate: { $gte: startOfMonth, $lte: endOfMonth }, status: { $ne: 'void' } } },
      { $unwind: '$shares' },
      { $match: { 'shares.ownerId': ownerObjectId } }, // <-- Fixed here
      { $group: { _id: null, total: { $sum: { $multiply: ['$total', { $divide: ['$shares.sharePercent', 100] }] } } } }
    ]);
    const shareBilled = Math.round(billedAgg[0]?.total || 0);

    // 2. Share of Rent Collected (from payments received this month)
    const collectedAgg = await PaymentModel.aggregate([
      { $match: { orgId, receivedAt: { $gte: startOfMonth, $lte: endOfMonth }, status: 'completed' } },
      { $unwind: '$shares' },
      { $match: { 'shares.ownerId': ownerObjectId } }, // <-- Fixed here
      { $group: { _id: null, total: { $sum: { $multiply: ['$amount', { $divide: ['$shares.sharePercent', 100] }] } } } }
    ]);
    const shareCollected = Math.round(collectedAgg[0]?.total || 0);

    // 3. Share of Expenses (from transactions this month)
    const { TransactionModel } = await import('../accounts/transaction.model.js');
    const expenseAgg = await TransactionModel.aggregate([
      { $match: { orgId, type: 'expense', date: { $gte: startOfMonth, $lte: endOfMonth } } },
      { $unwind: '$shares' },
      { $match: { 'shares.ownerId': ownerObjectId } }, // <-- Fixed here
      { $group: { _id: null, total: { $sum: { $multiply: ['$amount', { $divide: ['$shares.sharePercent', 100] }] } } } }
    ]);
    const shareExpenses = Math.round(expenseAgg[0]?.total || 0);

    // 4. Payouts to this owner this month
    const { OwnerPayoutModel } = await import('../accounts/ownerPayout.model.js');
    const payoutAgg = await OwnerPayoutModel.aggregate([
      { $match: { orgId, ownerId: ownerObjectId, paidAt: { $gte: startOfMonth, $lte: endOfMonth } } }, // <-- Fixed here
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const payouts = payoutAgg[0]?.total || 0;

    const netBalance = shareCollected - shareExpenses - payouts;

    return {
      period,
      ownerId,
      shareBilled,
      shareCollected,
      shareExpenses,
      payouts,
      netBalance,
    };
  }
}

export const reportsService = new ReportsService();