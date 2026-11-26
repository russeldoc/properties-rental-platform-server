import { Router } from 'express';
import { accountController } from './account.controller.js';

const router = Router();

router.get('/', accountController.getAll.bind(accountController));
router.get('/:id', accountController.getOne.bind(accountController));
router.post('/', accountController.create.bind(accountController));
router.patch('/:id', accountController.update.bind(accountController));

export const accountRoutes = router;