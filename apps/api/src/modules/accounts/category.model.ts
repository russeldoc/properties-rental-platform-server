import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const categoryMongooseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    type: { type: String, enum: ['income', 'expense'], required: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' }, // For sub-categories
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

categoryMongooseSchema.plugin(tenancyPlugin);
categoryMongooseSchema.index({ orgId: 1, type: 1, name: 1 }, { unique: true });

export const CategoryModel = mongoose.model('Category', categoryMongooseSchema);

/**
 * Seeds default categories for a new workspace
 */
export async function seedDefaultCategories(orgId: string) {
  const defaults = [
    { name: 'Rent Income', type: 'income' },
    { name: 'Service Charge Income', type: 'income' },
    { name: 'Maintenance', type: 'expense' },
    { name: 'Utilities', type: 'expense' },
    { name: 'Security/Guard', type: 'expense' },
    { name: 'Owner Payout', type: 'expense' },
  ];

  for (const cat of defaults) {
    await CategoryModel.updateOne(
      { orgId, name: cat.name },
      { $setOnInsert: { ...cat, orgId } },
      { upsert: true }
    );
  }
}