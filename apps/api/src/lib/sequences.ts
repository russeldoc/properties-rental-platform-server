import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  orgId: { type: String, required: true },
  key: { type: String, required: true }, // e.g., "invoice-2026", "receipt-2026"
  seq: { type: Number, default: 0 },
});

counterSchema.index({ orgId: 1, key: 1 }, { unique: true });

export const CounterModel = mongoose.model('Counter', counterSchema);

/**
 * Atomically increments and returns the next sequence number for a given key.
 * Uses MongoDB's findOneAndUpdate with $inc for atomicity.
 */
export async function getNextSequence(orgId: string, key: string): Promise<number> {
  const result = await CounterModel.findOneAndUpdate(
    { orgId, key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  ).lean();
  
  return result.seq;
}

/**
 * Formats an invoice number like INV-2026-000123
 */
export function formatInvoiceNumber(year: number, seq: number): string {
  return `INV-${year}-${String(seq).padStart(6, '0')}`;
}

/**
 * Formats a receipt number like RCP-2026-000456
 */
export function formatReceiptNumber(year: number, seq: number): string {
  return `RCP-${year}-${String(seq).padStart(6, '0')}`;
}