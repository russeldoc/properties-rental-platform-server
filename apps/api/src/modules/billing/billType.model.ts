import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const billTypeMongooseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    kind: { type: String, enum: ['rent', 'service', 'utility', 'other'], required: true },
    isMetered: { type: Boolean, default: false },
    defaultRate: { type: Number }, // for metered utilities (taka per unit)
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

billTypeMongooseSchema.plugin(tenancyPlugin);

billTypeMongooseSchema.index({ orgId: 1, name: 1 }, { unique: true });

export const BillTypeModel = mongoose.model('BillType', billTypeMongooseSchema);
export type BillTypeDocument = mongoose.InferSchemaType<typeof billTypeMongooseSchema>;

/**
 * Seeds default bill types for a new workspace
 */
export async function seedDefaultBillTypes(orgId: string) {
  const defaults = [
    { name: 'Rent', kind: 'rent', isMetered: false },
    { name: 'Service Charge', kind: 'service', isMetered: false },
    { name: 'Electricity', kind: 'utility', isMetered: true, defaultRate: 8.5 },
    { name: 'Water', kind: 'utility', isMetered: true, defaultRate: 5.0 },
    { name: 'Gas', kind: 'utility', isMetered: true, defaultRate: 10.0 },
  ];

  for (const billType of defaults) {
    await BillTypeModel.updateOne(
      { orgId, name: billType.name },
      { $setOnInsert: { ...billType, orgId } },
      { upsert: true }
    );
  }
}