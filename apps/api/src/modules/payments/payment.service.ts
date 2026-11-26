import { PaymentModel } from './payment.model.js';
import { TenantCreditModel } from './tenantCredit.model.js';
import { InvoiceModel } from '../billing/invoice.model.js';
import { AccountModel } from '../accounts/account.model.js';
import { TransactionModel } from '../accounts/transaction.model.js';
import { getNextSequence, formatReceiptNumber } from '../../lib/sequences.js';
import { withTransaction } from '../../db/withTransaction.js';
import { allocate } from '../../domain/allocation.js';
import { AppError } from '../../middleware/errorHandler.js';
import { checkIdempotency, storeIdempotencyResult } from '../../middleware/idempotency.js';
import type { Request } from 'express';
import mongoose from 'mongoose';

export class PaymentService {
  async collect(req: Request, data: any) {
    const { orgId } = req.workspace!;
    const collectedBy = (req as any).session?.userId;

    // Check idempotency
    const idempotencyCheck = await checkIdempotency(req);
    if (!idempotencyCheck) {
      throw new AppError('IDEMPOTENCY_CONFLICT', 'Request body does not match the original', 409);
    }
    if (idempotencyCheck.exists) {
      return { data: idempotencyCheck.response, statusCode: idempotencyCheck.statusCode };
    }

    // Validate reference uniqueness for non-cash
    if (data.method !== 'cash' && data.reference) {
      const existing = await PaymentModel.findOne({ orgId, reference: data.reference }).lean();
      if (existing) {
        throw new AppError('REFERENCE_EXISTS', 'This reference number has already been used', 409);
      }
    }

    // Get tenant's unpaid invoices
    const invoices = await InvoiceModel.find({
      orgId,
      tenantId: data.tenantId,
      status: { $in: ['issued', 'partial'] },
      deletedAt: null,
    })
      .sort({ dueDate: 1 }) // oldest due first
      .lean();

    if (invoices.length === 0 && data.amount > 0) {
      // No invoices, all becomes credit
      // We'll handle this in the transaction
    }

    // Allocate payment
    const invoicesToAllocate = invoices.map((inv) => ({
      invoiceId: inv._id.toString(),
      balance: inv.balance,
    }));

    const { allocations, credit } = allocate(invoicesToAllocate, data.amount);

    // Get or create collector's cash-in-hand account
    let accountId = data.accountId;
    if (!accountId) {
      // Default to collector's cash-in-hand account
      let account = await AccountModel.findOne({
        orgId,
        holderUserId: collectedBy,
        type: 'cash_in_hand',
      }).lean();

      if (!account) {
        account = await AccountModel.create({
          orgId,
          name: `${collectedBy} Cash-in-Hand`,
          type: 'cash_in_hand',
          holderUserId: collectedBy,
          openingBalance: 0,
          createdBy: collectedBy,
        });
      }
      accountId = account._id;
    }

    // TODO: In a real implementation, we would call resolveShares() here
    // For now, use a placeholder
    // Calculate owner shares from allocated invoices
const ownerAmounts = new Map<string, number>();

const allocatedAmount = allocations.reduce(
  (total, allocation) => total + allocation.amount,
  0
);

for (const allocation of allocations) {
  const invoice = invoices.find(
    (inv) => inv._id.toString() === allocation.invoiceId
  );

  if (!invoice) {
    throw new AppError(
      'INVOICE_NOT_FOUND',
      'Invoice not found while calculating owner shares',
      404
    );
  }

  const invoiceShares = invoice.shares ?? [];

  if (invoiceShares.length === 0) {
    throw new AppError(
      'OWNER_SHARES_NOT_FOUND',
      `Owner shares are missing for invoice ${allocation.invoiceId}`,
      400
    );
  }

  for (const share of invoiceShares) {
    const ownerId = share.ownerId.toString();

    const ownerAmount =
      (allocation.amount * share.sharePercent) / 100;

    ownerAmounts.set(
      ownerId,
      (ownerAmounts.get(ownerId) ?? 0) + ownerAmount
    );
  }
}

// Convert calculated amounts into percentages
const ownerEntries = Array.from(ownerAmounts.entries());

const shares = ownerEntries.map(([ownerId, amount]) => ({
  ownerId: new mongoose.Types.ObjectId(ownerId),
  sharePercent: allocatedAmount > 0
    ? Number(((amount / allocatedAmount) * 100).toFixed(2))
    : 0,
}));

    // Execute in transaction
    const result = await withTransaction(async (session) => {
      // Generate receipt number
      const year = new Date().getFullYear();
      const seq = await getNextSequence(orgId, `receipt-${year}`);
      const receiptNo = formatReceiptNumber(year, seq);

      // Determine property and unit from first allocation or tenant
      let propertyId, unitId;
      if (allocations.length > 0) {
      const firstInvoice = await InvoiceModel.findOne({
        _id: allocations[0].invoiceId,
        orgId,
      }).session(session).lean();

      if (!firstInvoice) {
        throw new AppError('INVOICE_NOT_FOUND', 'Invoice not found', 404);
      }
        propertyId = firstInvoice!.propertyId;
        unitId = firstInvoice!.unitId;
      } else {
        // No invoices, get from tenant's active lease
        const { LeaseModel } = await import('../tenants/lease.model.js');
        const activeLease = await LeaseModel.findOne({
          orgId,
          tenantId: data.tenantId,
          status: 'active',
        }).lean();
        if (!activeLease) {
          throw new AppError('NO_ACTIVE_LEASE', 'Tenant has no active lease', 400);
        }
        propertyId = activeLease.propertyId;
        unitId = activeLease.unitId;
      }

      // Create payment
      const payment = await PaymentModel.create([{
        propertyId,
        unitId,
        tenantId: data.tenantId,
        receiptNo,
        method: data.method,
        amount: data.amount,
        receivedAt: new Date(),
        collectedBy,
        reference: data.reference,
        proofDocId: data.proofDocId,
        accountId,
        cashStatus: data.method === 'cash' ? 'with_collector' : undefined,
        allocations: allocations.map((a) => ({
          invoiceId: a.invoiceId,
          amount: a.amount,
        })),
        credit,
        shares,
        status: 'completed',
        orgId,
        createdBy: collectedBy,
      }], { session });

      // Update invoices
      for (const allocation of allocations) {
      await InvoiceModel.findOneAndUpdate(
        { _id: allocation.invoiceId, orgId },
        {
          $inc: { paid: allocation.amount, balance: -allocation.amount },
          $set: {
            status: allocation.amount > 0 ? 'partial' : 'paid',
          },
        },
        { new: true, session }
      );

        // Check if fully paid
      const invoice = await InvoiceModel.findOne({
        _id: allocation.invoiceId,
        orgId,
      }).session(session).lean();
        if (invoice && invoice.balance === 0) {
          await InvoiceModel.findOneAndUpdate(
            { _id: allocation.invoiceId, orgId },
            { $set: { status: 'paid' } },
            { new: true, session }
          );
        }
      }

      // Handle tenant credit
      if (credit > 0) {
        const { LeaseModel } = await import('../tenants/lease.model.js');
        const activeLease = await LeaseModel.findOne({
          orgId,
          tenantId: data.tenantId,
          status: 'active',
        }).lean();

        if (activeLease) {
          await TenantCreditModel.findOneAndUpdate(
            { orgId, tenantId: data.tenantId, leaseId: activeLease._id },
            {
              $inc: { balance: credit },
              $push: {
                entries: {
                  amount: credit,
                  refType: 'payment',
                  refId: payment[0]._id,
                },
              },
            },
            { upsert: true, session }
          );
        }
      }

      // Create income transaction
      await TransactionModel.create([{
        type: 'income',
        accountId,
        amount: data.amount,
        date: new Date(),
        categoryId: null, // TODO: create default income categories
        propertyId,
        paymentId: payment[0]._id,
        shares,
        note: `Payment ${receiptNo}`,
        orgId,
        createdBy: collectedBy,
      }], { session });

      return payment[0];
    });

    // Store idempotency result
    await storeIdempotencyResult(req, result, 201);

    return { data: result, statusCode: 201 };
  }

  async reverse(orgId: string, paymentId: string, reason: string, userId: string) {
    const payment = await PaymentModel.findOne({ orgId, _id: paymentId }).lean();
    if (!payment) throw new AppError('NOT_FOUND', 'Payment not found', 404);

    if (payment.status === 'reversed') {
      throw new AppError('ALREADY_REVERSED', 'Payment is already reversed', 400);
    }

    return withTransaction(async (session) => {
      // Mark payment as reversed
      await PaymentModel.findOneAndUpdate(
  { _id: paymentId, orgId },
  {
    $set: {
      status: 'reversed',
      reversedAt: new Date(),
      reversalReason: reason,
    },
  },
  { new: true, session }
);

    // Undo invoice allocations
    for (const allocation of payment.allocations) {
      await InvoiceModel.findOneAndUpdate(
        {
          _id: allocation.invoiceId,
          orgId,
        },
        {
          $inc: {
            paid: -allocation.amount,
            balance: allocation.amount,
          },
          $set: {
            status: 'issued',
          },
        },
        { session }
      );

      // Check current invoice state
      const invoice = await InvoiceModel.findOne({
        _id: allocation.invoiceId,
        orgId,
      })
        .session(session)
        .lean();

      if (invoice && invoice.paid > 0) {
        await InvoiceModel.findOneAndUpdate(
          {
            _id: allocation.invoiceId,
            orgId,
          },
          {
            $set: { status: 'partial' },
          },
          { session }
        );
      }
    }


      // Undo tenant credit
      if (payment.credit > 0) {
        await TenantCreditModel.findOneAndUpdate(
          { orgId, tenantId: payment.tenantId },
          {
            $inc: { balance: -payment.credit },
            $push: {
              entries: {
                amount: -payment.credit,
                refType: 'payment',
                refId: paymentId,
              },
            },
          },
          { session }
        );
      }

      // Create opposite transaction
      await TransactionModel.create([{
        type: 'expense', // Reverse the income
        accountId: payment.accountId,
        amount: payment.amount,
        date: new Date(),
        categoryId: null,
        propertyId: payment.propertyId,
        paymentId,
        note: `Reversal: ${reason}`,
        orgId,
        createdBy: userId,
      }], { session });

      return { success: true };
    });
  }

  async getAll(orgId: string, filters?: { tenantId?: string; collectedBy?: string }) {
    const query: any = { orgId };
    if (filters?.tenantId) query.tenantId = filters.tenantId;
    if (filters?.collectedBy) query.collectedBy = filters.collectedBy;
    return PaymentModel.find(query).sort({ receivedAt: -1 }).lean();
  }

  async getOne(orgId: string, id: string) {
    const payment = await PaymentModel.findOne({ orgId, _id: id }).lean();
    if (!payment) throw new AppError('NOT_FOUND', 'Payment not found', 404);
    return payment;
  }
}

export const paymentService = new PaymentService();