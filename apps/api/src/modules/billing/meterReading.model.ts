import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const meterReadingMongooseSchema = new mongoose.Schema(
  {
    meterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Meter', required: true },
    unitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', required: true },
    period: { type: String, required: true }, // "YYYY-MM"
    previousReading: { type: Number, required: true },
    currentReading: { type: Number, required: true },
    unitsUsed: { type: Number, required: true },
    rate: { type: Number, required: true }, // taka per unit (can be decimal)
    amount: { type: Number, required: true }, // whole taka (rounded)
    readAt: { type: Date, default: Date.now },
    readBy: { type: String },
    invoiceId: { type: mongoose.Schema.Types.ObjectId },
  },
  { timestamps: true }
);

meterReadingMongooseSchema.plugin(tenancyPlugin);

meterReadingMongooseSchema.index({ orgId: 1, meterId: 1, period: 1 }, { unique: true });
meterReadingMongooseSchema.index({ orgId: 1, unitId: 1, period: 1 });

export const MeterReadingModel = mongoose.model('MeterReading', meterReadingMongooseSchema);
export type MeterReadingDocument = mongoose.InferSchemaType<typeof meterReadingMongooseSchema>;