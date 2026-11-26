import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const cashHandoverMongooseSchema = new mongoose.Schema(
  {
    fromUserId: { type: String, required: true }, // collector's userId
    toAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
    toOwnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner' }, // optional: if going to specific owner
    amount: { type: Number, required: true },
    paymentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Payment' }],
    handedOverAt: { type: Date, default: Date.now },
    confirmedBy: { type: String }, // userId of admin/accountant who confirmed
    confirmedAt: Date,
    status: { type: String, enum: ['pending', 'confirmed', 'disputed'], default: 'pending' },
    note: String,
    disputeReason: String,
  },
  { timestamps: true }
);

cashHandoverMongooseSchema.plugin(tenancyPlugin);

cashHandoverMongooseSchema.index({ orgId: 1, fromUserId: 1, status: 1 });
cashHandoverMongooseSchema.index({ orgId: 1, toAccountId: 1 });
cashHandoverMongooseSchema.index({ orgId: 1, status: 1, handedOverAt: -1 });

export const CashHandoverModel = mongoose.model('CashHandover', cashHandoverMongooseSchema);
export type CashHandoverDocument = mongoose.InferSchemaType<typeof cashHandoverMongooseSchema>;