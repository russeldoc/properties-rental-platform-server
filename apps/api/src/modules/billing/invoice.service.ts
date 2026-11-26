
import { InvoiceModel } from './invoice.model.js';
import { LeaseModel } from '../tenants/lease.model.js';
import { OwnerModel } from '../owners/owner.model.js';
import {
  getNextSequence,
  formatInvoiceNumber,
} from '../../lib/sequences.js';
import { AppError } from '../../middleware/errorHandler.js';
import { roundTaka } from '@rental/shared';

export class InvoiceService {
  // Get all invoices
  async getAll(
    orgId: string,
    filters?: {
      tenantId?: string;
      status?: string;
      period?: string;
    }
  ) {
    const query: any = { orgId };

    if (filters?.tenantId) query.tenantId = filters.tenantId;
    if (filters?.status) query.status = filters.status;
    if (filters?.period) query.period = filters.period;

    return InvoiceModel.find(query)
      .sort({ issueDate: -1, invoiceNo: -1 })
      .lean();
  }

  // Get a single invoice
  async getOne(orgId: string, id: string) {
    const invoice = await InvoiceModel.findOne({
      orgId,
      _id: id,
    }).lean();

    if (!invoice) {
      throw new AppError('NOT_FOUND', 'Invoice not found', 404);
    }

    return invoice;
  }

  // Create a manual invoice
  async createManual(orgId: string, createdBy: string, data: any) {
    // 1. Validate lease exists and is active
    const lease = await LeaseModel.findOne({
      orgId,
      _id: data.leaseId,
      status: 'active',
    }).lean();

    if (!lease) {
      throw new AppError(
        'LEASE_NOT_ACTIVE',
        'Lease is not active',
        400
      );
    }

    // 2. Validate owner exists and is active
    const owner = await OwnerModel.findOne({
      orgId,
      _id: data.ownerId,
      isActive: true,
    }).lean();

    if (!owner) {
      throw new AppError(
        'OWNER_NOT_FOUND',
        'Owner not found or inactive',
        404
      );
    }

    // 3. Generate invoice number
    const year = new Date().getFullYear();

    const seq = await getNextSequence(
      orgId,
      `invoice-${year}`
    );

    const invoiceNo = formatInvoiceNumber(year, seq);

    // 4. Calculate invoice totals
    const subtotal = data.lines.reduce(
      (sum: number, line: any) => sum + line.amount,
      0
    );

    const total = roundTaka(
      subtotal - (data.discount || 0) + (data.lateFee || 0)
    );

    // 5. Assign owner share
    const shares = [
      {
        ownerId: owner._id,
        sharePercent: 100,
      },
    ];

    // 6. Create invoice
    const invoice = await InvoiceModel.create({
      propertyId: lease.propertyId,
      unitId: lease.unitId,
      tenantId: lease.tenantId,
      leaseId: lease._id,
      invoiceNo,
      period: data.period,
      issueDate: new Date(),
      dueDate: new Date(data.dueDate),
      lines: data.lines,
      subtotal,
      discount: data.discount || 0,
      lateFee: data.lateFee || 0,
      total,
      paid: 0,
      balance: total,
      shares,
      status: 'issued',
      source: 'manual',
      orgId,
      createdBy,
    });

    return invoice;
  }

  // Void an invoice
  async voidInvoice(
    orgId: string,
    id: string,
    reason: string
  ) {
    const invoice = await InvoiceModel.findOne({
      orgId,
      _id: id,
    }).lean();

    if (!invoice) {
      throw new AppError('NOT_FOUND', 'Invoice not found', 404);
    }

    if (invoice.status === 'paid') {
      throw new AppError(
        'INVOICE_PAID',
        'Cannot void a fully paid invoice',
        400
      );
    }

    if (invoice.paid > 0) {
      throw new AppError(
        'INVOICE_HAS_PAYMENTS',
        'Cannot void an invoice with payments. Reverse the payments first.',
        400
      );
    }

    const updated = await InvoiceModel.findOneAndUpdate(
      {
        orgId,
        _id: id,
      },
      {
        $set: {
          status: 'void',
          voidedAt: new Date(),
          voidReason: reason,
        },
      },
      {
        new: true,
      }
    ).lean();

    return updated;
  }
}

export const invoiceService = new InvoiceService();
