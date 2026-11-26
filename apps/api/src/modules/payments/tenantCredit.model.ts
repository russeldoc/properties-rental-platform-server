import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const tenantCreditMongooseSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
    leaseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lease', required: true },
    balance: { type: Number, default: 0 }, // current credit balance
    entries: [{
      date: { type: Date, default: Date.now },
      amount: Number, // positive = added, negative = consumed
      refType: { type: String, enum: ['payment', 'invoice'] },
      refId: { type: mongoose.Schema.Types.ObjectId },
    }],
  },
  { timestamps: true }
);

tenantCreditMongooseSchema.plugin(tenancyPlugin);

tenantCreditMongooseSchema.index({ orgId: 1, tenantId: 1, leaseId: 1 }, { unique: true });

export const TenantCreditModel = mongoose.model('TenantCredit', tenantCreditMongooseSchema);