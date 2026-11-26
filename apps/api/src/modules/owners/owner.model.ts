import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const ownerMongooseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phones: [{ type: String, required: true }], // normalized to +8801XXXXXXXXX
    email: String,
    nid: {
      numberEnc: {
        ciphertext: String,
        iv: String,
        tag: String,
      },
      numberHash: String, // for lookups
      frontDocId: String,
      backDocId: String,
    },
    address: String,
    payout: {
      method: { type: String, enum: ['cash', 'bank', 'bkash'], default: 'cash' },
      bankName: String,
      accountNo: String,
      bkashNo: String,
    },
    isManagingOwner: { type: Boolean, default: false },
    userId: String, // Phase 2: link to Better Auth user
    notes: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ownerMongooseSchema.plugin(tenancyPlugin);

ownerMongooseSchema.index({ orgId: 1, name: 1 });
ownerMongooseSchema.index({ orgId: 1, phones: 1 });
ownerMongooseSchema.index({ orgId: 1, 'nid.numberHash': 1 }, { sparse: true });

export const OwnerModel = mongoose.model('Owner', ownerMongooseSchema);
export type OwnerDocument = mongoose.InferSchemaType<typeof ownerMongooseSchema>;