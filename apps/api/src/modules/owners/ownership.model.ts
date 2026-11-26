import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const ownershipMongooseSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner', required: true },
    scope: { type: String, enum: ['building', 'floor', 'unit'], required: true },
    unitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit' }, // Required if scope is 'unit'
    floorLabel: { type: String }, // Required if scope is 'floor'
    sharePercent: { type: Number, required: true, min: 0.01, max: 100 },
    effectiveFrom: { type: Date, default: Date.now },
    effectiveTo: { type: Date, default: null }, // null means currently active
  },
  { timestamps: true }
);

ownershipMongooseSchema.plugin(tenancyPlugin);

// Indexes for fast lookups when resolving shares for a unit
ownershipMongooseSchema.index({ orgId: 1, propertyId: 1, unitId: 1 });
ownershipMongooseSchema.index({ orgId: 1, propertyId: 1, scope: 1 });
ownershipMongooseSchema.index({ orgId: 1, ownerId: 1 });

export const OwnershipModel = mongoose.model('Ownership', ownershipMongooseSchema);
export type OwnershipDocument = mongoose.InferSchemaType<typeof ownershipMongooseSchema>;