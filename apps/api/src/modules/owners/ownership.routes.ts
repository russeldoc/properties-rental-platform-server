import { Router } from 'express';
import { ownershipController } from './ownership.controller.js';
import { validate } from '../../middleware/validate.js';
import { setOwnershipsSchema } from './ownership.controller.js'; // Re-using the schema

const router = Router({ mergeParams: true });

// We use PUT to replace all active ownerships for a property in one transaction
router.put(
  '/:propertyId/ownerships',
  validate(setOwnershipsSchema),
  ownershipController.setPropertyOwnerships.bind(ownershipController)
);

router.get(
  '/:propertyId/ownerships',
  ownershipController.getPropertyOwnerships.bind(ownershipController)
);

export const ownershipRoutes = router;