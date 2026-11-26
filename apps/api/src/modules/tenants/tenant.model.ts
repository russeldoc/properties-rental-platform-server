import mongoose from 'mongoose';
import { tenancyPlugin } from '../../db/plugins/tenancy.js';

const tenantMongooseSchema = new mongoose.Schema(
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
      numberHash: String,
      frontDocId: String,
      backDocId: String,
    },
    photoDocId: String,
    occupation: String,
    permanentAddress: String,
    emergencyContact: {
      name: String,
      relation: String,
      phone: String,
    },
    family: [{
      name: String,
      relation: String,
      age: Number,
      phone: String,
    }],
    helpers: [{
      role: { type: String, enum: ['driver', 'maid', 'cook', 'guard', 'other'] },
      name: String,
      phone: String,
      nidEnc: {
        ciphertext: String,
        iv: String,
        tag: String,
      },
    }],
    status: { type: String, enum: ['active', 'former'], default: 'active' },
    preferredLanguage: { type: String, enum: ['en', 'bn'], default: 'en' },
    notes: String,
  },
  { timestamps: true }
);

tenantMongooseSchema.plugin(tenancyPlugin);

tenantMongooseSchema.index({ orgId: 1, name: 1 });
tenantMongooseSchema.index({ orgId: 1, phones: 1 });
tenantMongooseSchema.index({ orgId: 1, 'nid.numberHash': 1 }, { sparse: true });
tenantMongooseSchema.index({ orgId: 1, status: 1 });
// Text index for search
tenantMongooseSchema.index({ name: 'text', phones: 'text' });

export const TenantModel = mongoose.model('Tenant', tenantMongooseSchema);
export type TenantDocument = mongoose.InferSchemaType<typeof tenantMongooseSchema>;