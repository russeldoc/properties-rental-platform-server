import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';
import { propertySchema } from '@rental/shared';

// Extend the shared schema with Mongoose-specific options if needed, 
// but we rely on the shared Zod schema for validation.
const propertyMongooseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: { type: String, required: true },
    type: { type: String, enum: ['residential', 'commercial', 'mixed'], required: true },
    address: {
      line: String,
      division: String,
      district: String,
      upazila: String,
      postcode: String,
    },
    floors: [{
      label: { type: String, required: true },
      order: { type: Number, required: true },
    }],
    ownershipMode: { type: String, enum: ['building_share', 'by_unit'], default: 'by_unit' },
    notes: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Apply our custom tenancy plugin (adds orgId, deletedAt, and enforces orgId on queries)
propertyMongooseSchema.plugin(tenancyPlugin);

// Indexes
propertyMongooseSchema.index({ orgId: 1, code: 1 }, { unique: true });
propertyMongooseSchema.index({ orgId: 1, name: 1 });

export const PropertyModel = mongoose.model('Property', propertyMongooseSchema);
export type PropertyDocument = mongoose.InferSchemaType<typeof propertyMongooseSchema>;