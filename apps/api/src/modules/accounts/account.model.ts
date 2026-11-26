import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const accountMongooseSchema = new mongoose.Schema(
  {
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' },
    name: { type: String, required: true },
    type: { type: String, enum: ['cash', 'cash_in_hand', 'bank', 'mobile_wallet'], required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner' }, // empty = shared building cash box
    holderUserId: String, // for cash_in_hand
    bankName: String,
    accountNo: String,
    openingBalance: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

accountMongooseSchema.plugin(tenancyPlugin);

accountMongooseSchema.index({ orgId: 1, name: 1 });
accountMongooseSchema.index({ orgId: 1, holderUserId: 1 });

export const AccountModel = mongoose.model('Account', accountMongooseSchema);