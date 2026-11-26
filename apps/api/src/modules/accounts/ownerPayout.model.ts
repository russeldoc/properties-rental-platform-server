import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const ownerPayoutMongooseSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner', required: true },
    amount: { type: Number, required: true },
    paidAt: { type: Date, default: Date.now },
    method: { type: String, enum: ['cash', 'bank', 'bkash'], required: true },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true }, // Source account (e.g., building cash box)
    reference: String, // Check number, bKash TrxID, etc.
    period: String, // e.g., "2026-11"
    note: String,
  },
  { timestamps: true }
);

ownerPayoutMongooseSchema.plugin(tenancyPlugin);
ownerPayoutMongooseSchema.index({ orgId: 1, ownerId: 1, paidAt: -1 });

export const OwnerPayoutModel = mongoose.model('OwnerPayout', ownerPayoutMongooseSchema);