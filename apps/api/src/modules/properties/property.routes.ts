import { Router } from 'express';
import { propertyController } from './property.controller.js';
import { validate } from '../../middleware/validate.js';
import { propertySchema } from '@rental/shared';

const router = Router();

router.get('/', propertyController.getAll.bind(propertyController));
router.get('/:id', propertyController.getOne.bind(propertyController));

// Use the shared Zod schema for validation!
router.post(
  '/',
  validate(propertySchema.omit({ id: true, orgId: true, createdAt: true, updatedAt: true, createdBy: true, deletedAt: true })),
  propertyController.create.bind(propertyController)
);

router.patch(
  '/:id',
  validate(propertySchema.partial().omit({ id: true, orgId: true, createdAt: true, updatedAt: true, createdBy: true, deletedAt: true })),
  propertyController.update.bind(propertyController)
);

router.delete('/:id', propertyController.delete.bind(propertyController));

export const propertyRoutes = router;