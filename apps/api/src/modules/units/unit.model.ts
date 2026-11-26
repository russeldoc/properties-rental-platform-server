import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';
import { UNIT_STATUSES, UNIT_TYPES, UNIT_TYPES_THAT_COUNT } from '@rental/shared';

const unitMongooseSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    floorLabel: { type: String, required: true },
    unitNo: { type: String, required: true },
    type: { type: String, enum: UNIT_TYPES, required: true },
    areaSqft: { type: Number },
    bedrooms: { type: Number },
    bathrooms: { type: Number },
    baseRent: { type: Number, default: 0 },
    serviceCharge: { type: Number, default: 0 },
    status: { type: String, enum: UNIT_STATUSES, default: 'vacant' },
    currentLeaseId: { type: mongoose.Schema.Types.ObjectId },
  },
  { timestamps: true }
);

// Apply tenancy plugin (adds orgId, deletedAt, enforces orgId on queries)
unitMongooseSchema.plugin(tenancyPlugin);

// Indexes
unitMongooseSchema.index({ orgId: 1, propertyId: 1, unitNo: 1 }, { unique: true });
unitMongooseSchema.index({ orgId: 1, status: 1 });
unitMongooseSchema.index({ orgId: 1, currentLeaseId: 1 }, { sparse: true });

export const UnitModel = mongoose.model('Unit', unitMongooseSchema);
export type UnitDocument = mongoose.InferSchemaType<typeof unitMongooseSchema>;