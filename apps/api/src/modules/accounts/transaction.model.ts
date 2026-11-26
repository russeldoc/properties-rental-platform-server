import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const transactionMongooseSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['income', 'expense', 'transfer'], required: true },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
    toAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' }, // for transfers
    categoryId: { type: mongoose.Schema.Types.ObjectId },
    amount: { type: Number, required: true },
    date: { type: Date, default: Date.now },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    shares: [{
      ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner' },
      sharePercent: Number,
    }],
    vendor: String,
    note: String,
    attachmentIds: [String],
  },
  { timestamps: true }
);

transactionMongooseSchema.plugin(tenancyPlugin);

transactionMongooseSchema.index({ orgId: 1, accountId: 1, date: -1 });
transactionMongooseSchema.index({ orgId: 1, type: 1, date: -1 });
transactionMongooseSchema.index({ orgId: 1, propertyId: 1, date: -1 });

export const TransactionModel = mongoose.model('Transaction', transactionMongooseSchema);