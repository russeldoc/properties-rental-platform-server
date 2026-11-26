import type { Schema, Query } from 'mongoose';

/**
 * Mongoose plugin that enforces multi-tenancy:
 * - Every find/update/delete must include orgId
 * - Soft-delete via deletedAt
 */
export function tenancyPlugin(schema: Schema): void {
  // Add standard fields
  schema.add({
    orgId: { type: String, required: true, index: true },
    createdBy: { type: String },
    deletedAt: { type: Date, default: null, index: true },
  });

  // Add timestamps if not already present
  if (!schema.options.timestamps) {
    schema.set('timestamps', true);
  }

  // Hide soft-deleted by default
  schema.pre(/^find/, function (this: Query<unknown, unknown>) {
    const filter = this.getFilter();
    if (!('deletedAt' in filter)) {
      this.where('deletedAt').equals(null);
    }
  });

  // Enforce orgId on find
  schema.pre(/^find/, function (this: Query<unknown, unknown>) {
    const filter = this.getFilter();
    if (!filter.orgId) {
      throw new Error('Tenancy violation: query missing orgId');
    }
  });

  // Enforce orgId on updateOne/updateMany/findOneAndUpdate
  schema.pre(/^update|^findOneAndUpdate|^deleteOne|^deleteMany|^countDocuments/, function (this: Query<unknown, unknown>) {
    const filter = this.getFilter();
    if (!filter.orgId) {
      throw new Error('Tenancy violation: mutation missing orgId');
    }
  });
}