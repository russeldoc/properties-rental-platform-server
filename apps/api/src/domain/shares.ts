import { OwnershipModel } from '../modules/owners/ownership.model.js';
import { UnitModel } from '../modules/units/unit.model.js';

export interface OwnerShare {
  ownerId: string;
  sharePercent: number;
}

/**
 * Resolves the owner shares for a specific unit on a given date.
 * Fallback order: unit-specific -> floor-specific -> building-wide.
 */
export async function resolveShares(
  orgId: string,
  propertyId: string,
  unitId: string,
  date: Date
): Promise<OwnerShare[]> {
  const unit = await UnitModel.findById(unitId).lean();
  if (!unit) return [];

  const targetDate = new Date(date);

  // 1. Try unit-specific ownership
  let ownerships = await OwnershipModel.find({
    orgId,
    propertyId,
    unitId,
    scope: 'unit',
    effectiveFrom: { $lte: targetDate },
    $or: [{ effectiveTo: null }, { effectiveTo: { $gte: targetDate } }],
  }).lean();

  if (ownerships.length > 0) {
    return ownerships.map((o) => ({ ownerId: o.ownerId.toString(), sharePercent: o.sharePercent }));
  }

  // 2. Try floor-specific ownership
  ownerships = await OwnershipModel.find({
    orgId,
    propertyId,
    floorLabel: unit.floorLabel,
    scope: 'floor',
    effectiveFrom: { $lte: targetDate },
    $or: [{ effectiveTo: null }, { effectiveTo: { $gte: targetDate } }],
  }).lean();

  if (ownerships.length > 0) {
    return ownerships.map((o) => ({ ownerId: o.ownerId.toString(), sharePercent: o.sharePercent }));
  }

  // 3. Try building-wide ownership
  ownerships = await OwnershipModel.find({
    orgId,
    propertyId,
    scope: 'building',
    effectiveFrom: { $lte: targetDate },
    $or: [{ effectiveTo: null }, { effectiveTo: { $gte: targetDate } }],
  }).lean();

  return ownerships.map((o) => ({ ownerId: o.ownerId.toString(), sharePercent: o.sharePercent }));
}