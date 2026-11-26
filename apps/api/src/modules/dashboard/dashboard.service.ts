import { InvoiceModel } from '../billing/invoice.model.js';
import { PaymentModel } from '../payments/payment.model.js';
import { UnitModel } from '../units/unit.model.js';
import { CashHandoverModel } from '../cash/cashHandover.model.js';
import { currentPeriod } from '@rental/shared';

export class DashboardService {
  async getSummary(orgId: string) {
    const period = currentPeriod(); // e.g., "2026-11"
    const startOfMonth = new Date(`${period}-01T00:00:00.000Z`);
    const endOfMonth = new Date(`${period}-31T23:59:59.999Z`);

    // 1. Billed this month (total of invoices issued this month)
    const billedAgg = await InvoiceModel.aggregate([
      { $match: { orgId, issueDate: { $gte: startOfMonth, $lte: endOfMonth }, status: { $ne: 'void' } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);
    const billedThisMonth = billedAgg[0]?.total || 0;

    // 2. Collected this month
    const collectedAgg = await PaymentModel.aggregate([
      { $match: { orgId, receivedAt: { $gte: startOfMonth, $lte: endOfMonth }, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const collectedThisMonth = collectedAgg[0]?.total || 0;

    // 3. Outstanding dues (total balance of all non-void, non-paid invoices)
    const duesAgg = await InvoiceModel.aggregate([
      { $match: { orgId, status: { $in: ['issued', 'partial'] }, deletedAt: null } },
      { $group: { _id: null, total: { $sum: '$balance' } } }
    ]);
    const outstandingDues = duesAgg[0]?.total || 0;

    // 4. Cash still with collectors (payments not yet handed over)
    const cashHoldingsAgg = await PaymentModel.aggregate([
      { $match: { orgId, method: 'cash', cashStatus: 'with_collector', status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const cashWithCollectors = cashHoldingsAgg[0]?.total || 0;

    // 5. Vacant units count
    const vacantUnitsCount = await UnitModel.countDocuments({ 
      orgId, 
      status: 'vacant', 
      deletedAt: null 
    });

    return {
      period,
      billedThisMonth,
      collectedThisMonth,
      outstandingDues,
      cashWithCollectors,
      vacantUnitsCount,
    };
  }
}

export const dashboardService = new DashboardService();