import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const invoiceMongooseSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    unitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', required: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
    leaseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lease', required: true },
    invoiceNo: { type: String, required: true },
    period: { type: String, required: true }, // "YYYY-MM"
    issueDate: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    lines: [{
      billTypeId: { type: mongoose.Schema.Types.ObjectId, ref: 'BillType' },
      description: String,
      qty: Number,
      unitPrice: Number,
      amount: Number, // whole taka
    }],
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    lateFee: { type: Number, default: 0 },
    total: { type: Number, required: true },
    paid: { type: Number, default: 0 },
    balance: { type: Number, required: true },
    shares: [{
      ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner' },
      sharePercent: Number,
    }],
    status: { type: String, enum: ['draft', 'issued', 'partial', 'paid', 'void'], default: 'draft' },
    source: { type: String, enum: ['auto', 'manual'], default: 'manual' },
    sentAt: Date,
    voidedAt: Date,
    voidReason: String,
  },
  { timestamps: true }
);

invoiceMongooseSchema.plugin(tenancyPlugin);

invoiceMongooseSchema.index({ orgId: 1, invoiceNo: 1 }, { unique: true });
invoiceMongooseSchema.index({ orgId: 1, propertyId: 1, status: 1, dueDate: 1 });
invoiceMongooseSchema.index({ orgId: 1, tenantId: 1, status: 1 });
// Partial unique index for auto invoices (prevents duplicates from job)
invoiceMongooseSchema.index(
  { orgId: 1, leaseId: 1, period: 1, source: 1 },
  { unique: true, partialFilterExpression: { source: 'auto', deletedAt: null } }
);

export const InvoiceModel = mongoose.model('Invoice', invoiceMongooseSchema);
export type InvoiceDocument = mongoose.InferSchemaType<typeof invoiceMongooseSchema>;