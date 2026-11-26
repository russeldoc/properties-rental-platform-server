import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const leaseMongooseSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    unitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', required: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    rent: { type: Number, required: true }, // whole taka, snapshot
    serviceCharge: { type: Number, default: 0 },
    advance: { type: Number, default: 0 },
    securityDeposit: { type: Number, default: 0 },
    dueDay: { type: Number, required: true, min: 1, max: 28 },
    lateFee: {
      mode: { type: String, enum: ['none', 'flat', 'percent'], default: 'none' },
      value: { type: Number, default: 0 },
      graceDays: { type: Number, default: 0 },
    },
    annualIncreasePercent: { type: Number, default: 0 },
    recurringCharges: [{
      billTypeId: String,
      description: String,
      amount: Number,
    }],
    renewalRemindDays: { type: Number, default: 30 },
    status: { type: String, enum: ['draft', 'active', 'ended', 'terminated'], default: 'draft' },
    endedAt: Date,
    endReason: String,
    documentIds: [String],
  },
  { timestamps: true }
);

leaseMongooseSchema.plugin(tenancyPlugin);

leaseMongooseSchema.index({ orgId: 1, unitId: 1, status: 1 });
leaseMongooseSchema.index({ orgId: 1, tenantId: 1, status: 1 });
leaseMongooseSchema.index({ orgId: 1, endDate: 1 });
// Partial unique index: a unit cannot have two active leases
leaseMongooseSchema.index(
  { orgId: 1, unitId: 1 },
  { unique: true, partialFilterExpression: { status: 'active', deletedAt: null } }
);

export const LeaseModel = mongoose.model('Lease', leaseMongooseSchema);
export type LeaseDocument = mongoose.InferSchemaType<typeof leaseMongooseSchema>;