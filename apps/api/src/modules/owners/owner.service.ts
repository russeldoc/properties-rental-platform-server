import { ownerRepo } from './owner.repo.js';
import { Owner } from '@rental/shared';
import { encrypt, decrypt, hashForLookup } from '../../lib/crypto.js';
import { normalizePhone } from '@rental/shared';

export class OwnerService {
  async getAll(orgId: string) {
    const owners = await ownerRepo.findAll(orgId);
    return owners.map((o) => this.formatOwner(o));
  }

  async getOne(orgId: string, id: string) {
    const owner = await ownerRepo.findById(orgId, id);
    return this.formatOwner(owner);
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

    return ownerRepo.create({
      name: data.name,
      phones: normalizedPhones,
      email: data.email,
      nid: nidData,
      address: data.address,
      payout: data.payout || { method: 'cash' },
      isManagingOwner: data.isManagingOwner || false,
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
    if (data.payout) updateData.payout = data.payout;
    if (data.isManagingOwner !== undefined) updateData.isManagingOwner = data.isManagingOwner;
    
    // If updating NID
    if (data.nidNumber) {
      updateData.nid = {
        numberEnc: encrypt(data.nidNumber),
        numberHash: hashForLookup(data.nidNumber),
      };
    }

    return ownerRepo.update(orgId, id, updateData);
  }

  async delete(orgId: string, id: string) {
    return ownerRepo.softDelete(orgId, id);
  }

  // Helper to decrypt NID when returning data
  private formatOwner(owner: any) {
    const formatted = { ...owner };
    if (owner.nid?.numberEnc) {
      formatted.nidNumber = decrypt(owner.nid.numberEnc);
      // Hide the encrypted blobs from the API response
      delete formatted.nid.numberEnc;
      delete formatted.nid.numberHash;
    }
    return formatted;
  }
}

export const ownerService = new OwnerService();