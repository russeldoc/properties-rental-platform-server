import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const paymentMongooseSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    unitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', required: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
    receiptNo: { type: String, required: true },
    method: { type: String, enum: ['cash', 'bkash', 'nagad', 'rocket', 'bank', 'cheque'], required: true },
    amount: { type: Number, required: true }, // whole taka
    receivedAt: { type: Date, default: Date.now },
    collectedBy: { type: String, required: true }, // userId
    reference: String, // TrxID for non-cash
    proofDocId: String,
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
    cashStatus: { type: String, enum: ['with_collector', 'handed_over'] }, // cash only
    handoverId: { type: mongoose.Schema.Types.ObjectId },
    allocations: [{
      invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice' },
      amount: Number,
    }],
    credit: { type: Number, default: 0 }, // leftover becomes tenant credit
    shares: [{
      ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner' },
      sharePercent: Number,
    }],
    status: { type: String, enum: ['completed', 'reversed'], default: 'completed' },
    reversedAt: Date,
    reversalReason: String,
  },
  { timestamps: true }
);

paymentMongooseSchema.plugin(tenancyPlugin);

paymentMongooseSchema.index({ orgId: 1, receiptNo: 1 }, { unique: true });
paymentMongooseSchema.index({ orgId: 1, tenantId: 1, receivedAt: -1 });
paymentMongooseSchema.index({ orgId: 1, collectedBy: 1, receivedAt: -1 });
paymentMongooseSchema.index({ orgId: 1, cashStatus: 1 });
paymentMongooseSchema.index({ orgId: 1, reference: 1 }, { sparse: true }); // catch duplicate TrxIDs

export const PaymentModel = mongoose.model('Payment', paymentMongooseSchema);
export type PaymentDocument = mongoose.InferSchemaType<typeof paymentMongooseSchema>;