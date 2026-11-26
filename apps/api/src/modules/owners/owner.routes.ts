import { Router } from 'express';
import { ownerController } from './owner.controller.js';
// Note: We skip strict Zod validation on NID here for simplicity, 
// but in a real app you'd create an `ownerCreateSchema` in shared that accepts `nidNumber` as a string.

const router = Router();

router.get('/', ownerController.getAll.bind(ownerController));
router.get('/:id', ownerController.getOne.bind(ownerController));
router.post('/', ownerController.create.bind(ownerController));
router.patch('/:id', ownerController.update.bind(ownerController));
router.delete('/:id', ownerController.delete.bind(ownerController));

export const ownerRoutes = router;