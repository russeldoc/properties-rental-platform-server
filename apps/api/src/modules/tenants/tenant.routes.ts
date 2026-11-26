import { Router } from 'express';
import { tenantController } from './tenant.controller.js';

const router = Router();

router.get('/', tenantController.getAll.bind(tenantController));
router.get('/:id', tenantController.getOne.bind(tenantController));
router.post('/', tenantController.create.bind(tenantController));
router.patch('/:id', tenantController.update.bind(tenantController));
router.delete('/:id', tenantController.delete.bind(tenantController));

export const tenantRoutes = router;