
import { OwnershipModel } from './ownership.model.js';
import { withTransaction } from '../../db/withTransaction.js';
import { AppError } from '../../middleware/errorHandler.js';

export class OwnershipService {
  /**
   * Replaces all active ownerships for a property.
   * Validates that shares for each unit (or building) sum to exactly 100%.
   */
  async setPropertyOwnerships(
    orgId: string,
    propertyId: string,
    newOwnerships: Array<{
      ownerId: string;
      scope: 'building' | 'floor' | 'unit';
      unitId?: string;
      floorLabel?: string;
      sharePercent: number;
    }>
  ) {
    return withTransaction(async (session) => {
      // 1. Group ownership shares by target
      const shareTotals = new Map<string, number>();

      for (const own of newOwnerships) {
        const targetKey =
          own.scope === 'unit' ? own.unitId! : 'building';

        const currentTotal = shareTotals.get(targetKey) || 0;

        if (own.sharePercent <= 0 || own.sharePercent > 100) {
          throw new AppError(
            'INVALID_SHARE',
            'Share percent must be between 0.01 and 100',
            400
          );
        }

        shareTotals.set(targetKey, currentTotal + own.sharePercent);
      }

      // 2. Validate ownership shares
      for (const [targetKey, total] of shareTotals.entries()) {
        if (Math.abs(total - 100) > 0.01) {
          const targetName =
            targetKey === 'building' ? 'the building' : `unit ${targetKey}`;

          throw new AppError(
            'OWNER_SHARES_NOT_100',
            `Shares for ${targetName} must total exactly 100%. Current total: ${total}%`,
            400
          );
        }
      }

      // 3. Close existing active ownership records
      await OwnershipModel.updateMany(
        { orgId, propertyId, effectiveTo: null },
        { $set: { effectiveTo: new Date() } },
        { session }
      );

      // 4. Insert new ownership records
      const docsToInsert = newOwnerships.map((own) => ({
        ...own,
        orgId,
        propertyId,
        effectiveFrom: new Date(),
        effectiveTo: null,
      }));

      const inserted = await OwnershipModel.insertMany(
        docsToInsert,
        { session }
      );

      return inserted;
    });
  }

  /**
   * Returns active ownership records for a property.
   */
  async getPropertyOwnerships(orgId: string, propertyId: string) {
    return OwnershipModel.find({
      orgId,
      propertyId,
      effectiveTo: null,
    })
      .populate({
        path: 'ownerId',
        select: 'name phones',
        match: { orgId },
      })
      .lean();
  }
}

export const ownershipService = new OwnershipService();
