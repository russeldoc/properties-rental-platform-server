import { tenantRepo } from './tenant.repo.js';
import { encrypt, decrypt, hashForLookup } from '../../lib/crypto.js';
import { normalizePhone } from '@rental/shared';
import { AppError } from '../../middleware/errorHandler.js';

export class TenantService {
  async getAll(orgId: string, search?: string) {
    const tenants = await tenantRepo.findAll(orgId, search);
    return tenants.map((t) => this.formatTenant(t));
  }

  async getOne(orgId: string, id: string) {
    const tenant = await tenantRepo.findById(orgId, id);
    return this.formatTenant(tenant);
  }

  async create(orgId: string, createdBy: string, data: any) {
    // Normalize phones
    const normalizedPhones = data.phones.map((p: string) => normalizePhone(p));

    // Encrypt NID if provided
    let nidData = undefined;
    if (data.nidNumber) {
      nidData = {
        numberEnc: encrypt(data.nidNumber),
        numberHash: hashForLookup(data.nidNumber),
      };
    }

    // Encrypt helper NIDs
    const helpers = (data.helpers || []).map((h: any) => ({
      ...h,
      nidEnc: h.nidNumber ? encrypt(h.nidNumber) : undefined,
    }));

    return tenantRepo.create({
      name: data.name,
      phones: normalizedPhones,
      email: data.email,
      nid: nidData,
      occupation: data.occupation,
      permanentAddress: data.permanentAddress,
      emergencyContact: data.emergencyContact,
      family: data.family,
      helpers,
      preferredLanguage: data.preferredLanguage || 'en',
      notes: data.notes,
      orgId,
      createdBy,
    });
  }

  async update(orgId: string, id: string, data: any) {
    const updateData: any = {};
    if (data.name) updateData.name = data.name;
    if (data.phones) updateData.phones = data.phones.map((p: string) => normalizePhone(p));
    if (data.email !== undefined) updateData.email = data.email;
    if (data.occupation !== undefined) updateData.occupation = data.occupation;
    if (data.permanentAddress !== undefined) updateData.permanentAddress = data.permanentAddress;
    if (data.emergencyContact) updateData.emergencyContact = data.emergencyContact;
    if (data.family) updateData.family = data.family;
    if (data.preferredLanguage) updateData.preferredLanguage = data.preferredLanguage;

    if (data.nidNumber) {
      updateData.nid = {
        numberEnc: encrypt(data.nidNumber),
        numberHash: hashForLookup(data.nidNumber),
      };
    }

    return tenantRepo.update(orgId, id, updateData);
  }

  async delete(orgId: string, id: string) {
    // Business rule: Cannot delete a tenant with an active lease
    const { LeaseModel } = await import('../leases/lease.model.js');
    const activeLease = await LeaseModel.findOne({
      orgId,
      tenantId: id,
      status: 'active',
      deletedAt: null,
    }).lean();

    if (activeLease) {
      throw new AppError(
        'TENANT_HAS_ACTIVE_LEASE',
        'Cannot delete a tenant with an active lease. End the lease first.',
        409
      );
    }

    return tenantRepo.softDelete(orgId, id);
  }

  private formatTenant(tenant: any) {
    const formatted = { ...tenant };
    if (tenant.nid?.numberEnc) {
      formatted.nidNumber = decrypt(tenant.nid.numberEnc);
      delete formatted.nid.numberEnc;
      delete formatted.nid.numberHash;
    }
    if (tenant.helpers) {
      formatted.helpers = tenant.helpers.map((h: any) => ({
        ...h,
        nidNumber: h.nidEnc ? decrypt(h.nidEnc) : undefined,
        nidEnc: undefined,
      }));
    }
    return formatted;
  }
}

export const tenantService = new TenantService();