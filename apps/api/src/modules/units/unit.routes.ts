import { Router } from 'express';
import { unitController } from './unit.controller.js';
import { validate } from '../../middleware/validate.js';
import { unitSchema } from '@rental/shared';

const router = Router();

router.get('/', unitController.getAll.bind(unitController));
router.get('/:id', unitController.getOne.bind(unitController));

router.post(
  '/',
  validate(unitSchema.omit({ id: true, orgId: true, createdAt: true, updatedAt: true, createdBy: true, deletedAt: true })),
  unitController.create.bind(unitController)
);

router.patch(
  '/:id',
  validate(unitSchema.partial().omit({ id: true, orgId: true, createdAt: true, updatedAt: true, createdBy: true, deletedAt: true })),
  unitController.update.bind(unitController)
);

router.delete('/:id', unitController.delete.bind(unitController));

export const unitRoutes = router;