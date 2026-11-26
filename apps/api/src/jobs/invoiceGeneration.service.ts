import mongoose from 'mongoose';
import { LeaseModel } from '../modules/tenants/lease.model.js';
import { InvoiceModel } from '../modules/billing/invoice.model.js';
import { MeterReadingModel } from '../modules/billing/meterReading.model.js';
import { TenantCreditModel } from '../modules/payments/tenantCredit.model.js';
import { PaymentModel } from '../modules/payments/payment.model.js';
import { JobRunModel } from './jobRun.model.js';
import { resolveShares } from '../domain/shares.js';
import { getNextSequence, formatInvoiceNumber } from '../lib/sequences.js';
import { currentPeriod } from '@rental/shared';
import { logger } from '../lib/logger.js';

export class InvoiceGenerationService {
  async run(orgId: string) {
    const period = currentPeriod(); // e.g., "2026-11"
    const today = new Date();

    // 1. Idempotency check via jobRuns
    try {
      await JobRunModel.create({
        jobName: 'invoice-generation',
        orgId,
        period,
        status: 'running',
      });
    } catch (err: any) {
      if (err.code === 11000) {
        logger.info({ orgId, period }, 'Invoice generation already ran for this period');
        return { success: true, message: 'Already completed for this period' };
      }
      throw err;
    }

    try {
      // 2. Find active leases where billing day has arrived (or passed) this month
      const leases = await LeaseModel.find({
        orgId,
        status: 'active',
        dueDay: { $lte: today.getDate() },
        deletedAt: null,
      }).lean();

      let generatedCount = 0;

      for (const lease of leases) {
        // 3. Check if auto invoice already exists for this lease + period
        const existingInvoice = await InvoiceModel.findOne({
          orgId,
          leaseId: lease._id,
          period,
          source: 'auto',
        }).lean();

        if (existingInvoice) continue; // Skip, already generated

        // 4. Build invoice lines
        const lines: any[] = [];
        let subtotal = 0;

        // Rent
        if (lease.rent > 0) {
          lines.push({ description: 'Monthly Rent', qty: 1, unitPrice: lease.rent, amount: lease.rent });
          subtotal += lease.rent;
        }

        // Service Charge
        if (lease.serviceCharge > 0) {
          lines.push({ description: 'Service Charge', qty: 1, unitPrice: lease.serviceCharge, amount: lease.serviceCharge });
          subtotal += lease.serviceCharge;
        }

        // Recurring Charges
        if (lease.recurringCharges && lease.recurringCharges.length > 0) {
          for (const rc of lease.recurringCharges) {
            lines.push({ description: rc.description, qty: 1, unitPrice: rc.amount, amount: rc.amount });
            subtotal += rc.amount;
          }
        }

        // Meter Readings for this period not yet invoiced
        const meterReadings = await MeterReadingModel.find({
          orgId,
          unitId: lease.unitId,
          period,
          invoiceId: null, // Not yet linked to an invoice
        }).lean();

        for (const reading of meterReadings) {
          lines.push({ 
            description: `Utility: ${reading.type} (${reading.unitsUsed} units @ ৳${reading.rate})`, 
            qty: reading.unitsUsed, 
            unitPrice: reading.rate, 
            amount: reading.amount 
          });
          subtotal += reading.amount;
        }

        if (lines.length === 0) continue; // Nothing to bill

        // 5. Resolve owner shares
        const shares = await resolveShares(orgId, lease.propertyId.toString(), lease.unitId.toString(), today);

        // 6. Generate Invoice Number
        const year = today.getFullYear();
        const seq = await getNextSequence(orgId, `invoice-${year}`);
        const invoiceNo = formatInvoiceNumber(year, seq);

        // Calculate due date (e.g., if dueDay is 5, and today is 20, due date is 5th of *next* month, or we can just use the lease dueDay of current month)
        const dueDate = new Date(today.getFullYear(), today.getMonth(), lease.dueDay);
        if (dueDate < today) {
          dueDate.setMonth(dueDate.getMonth() + 1); // Push to next month if already passed
        }

        // 7. Create Invoice
        const invoice = await InvoiceModel.create({
          orgId,
          propertyId: lease.propertyId,
          unitId: lease.unitId,
          tenantId: lease.tenantId,
          leaseId: lease._id,
          invoiceNo,
          period,
          issueDate: today,
          dueDate,
          lines,
          subtotal,
          discount: 0,
          lateFee: 0,
          total: subtotal,
          paid: 0,
          balance: subtotal,
          shares,
          status: 'issued',
          source: 'auto',
          createdBy: 'system-job',
        });

        // 8. Link meter readings to this invoice
        if (meterReadings.length > 0) {
          await MeterReadingModel.updateMany(
            { _id: { $in: meterReadings.map((m) => m._id) } },
            { $set: { invoiceId: invoice._id } }
          );
        }

        // 9. Apply Tenant Credits (if any)
        const creditRecord = await TenantCreditModel.findOne({
          orgId,
          tenantId: lease.tenantId,
          leaseId: lease._id,
          balance: { $gt: 0 },
        }).lean();

        if (creditRecord && creditRecord.balance > 0) {
          const creditToApply = Math.min(creditRecord.balance, invoice.total);
          
          // Create an automatic "credit" payment
          await PaymentModel.create({
            orgId,
            propertyId: lease.propertyId,
            unitId: lease.unitId,
            tenantId: lease.tenantId,
            receiptNo: `CRD-${year}-${String(seq).padStart(6, '0')}`,
            method: 'cash', // Internal credit adjustment
            amount: creditToApply,
            receivedAt: today,
            collectedBy: 'system-job',
            accountId: new mongoose.Types.ObjectId(), // Placeholder, or create a "Tenant Credit" account
            allocations: [{ invoiceId: invoice._id, amount: creditToApply }],
            credit: 0,
            shares,
            status: 'completed',
            createdBy: 'system-job',
          });

          // Update invoice
          await InvoiceModel.findByIdAndUpdate(invoice._id, {
            $inc: { paid: creditToApply, balance: -creditToApply },
            $set: { status: creditToApply >= invoice.total ? 'paid' : 'partial' },
          });

          // Update tenant credit balance
          await TenantCreditModel.findByIdAndUpdate(creditRecord._id, {
            $inc: { balance: -creditToApply },
            $push: {
              entries: {
                date: today,
                amount: -creditToApply,
                refType: 'invoice',
                refId: invoice._id,
              },
            },
          });
        }

        generatedCount++;
      }

      // Mark job as completed
      await JobRunModel.findOneAndUpdate(
        { jobName: 'invoice-generation', orgId, period },
        { $set: { status: 'completed', finishedAt: new Date() } }
      );

      logger.info({ orgId, period, generatedCount }, 'Invoice generation completed successfully');
      return { success: true, generatedCount };

    } catch (error: any) {
      await JobRunModel.findOneAndUpdate(
        { jobName: 'invoice-generation', orgId, period },
        { $set: { status: 'failed', finishedAt: new Date(), error: error.message } }
      );
      logger.error({ orgId, period, error: error.message }, 'Invoice generation failed');
      throw error;
    }
  }
}

export const invoiceGenerationService = new InvoiceGenerationService();