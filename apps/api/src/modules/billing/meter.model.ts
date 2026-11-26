import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const meterMongooseSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    unitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', required: true },
    type: { type: String, enum: ['electricity', 'water', 'gas'], required: true },
    meterNo: { type: String, required: true },
    isSubMeter: { type: Boolean, default: false },
  },
  { timestamps: true }
);

meterMongooseSchema.plugin(tenancyPlugin);

meterMongooseSchema.index({ orgId: 1, unitId: 1, type: 1 });
meterMongooseSchema.index({ orgId: 1, meterNo: 1 }, { unique: true });

export const MeterModel = mongoose.model('Meter', meterMongooseSchema);
export type MeterDocument = mongoose.InferSchemaType<typeof meterMongooseSchema>;