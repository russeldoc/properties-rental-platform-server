import { Router } from 'express';
import { CategoryModel, seedDefaultCategories } from './category.model.js';
import { AppError } from '../../middleware/errorHandler.js';

const router = Router();

router.get('/', async (req, res) => {
  const { orgId } = req.workspace!;
  const { type } = req.query;
  const query: any = { orgId, isActive: true };
  if (type) query.type = type;
  
  const categories = await CategoryModel.find(query).sort({ type: 1, name: 1 }).lean();
  res.json({ data: categories });
});

router.post('/', async (req, res) => {
  const { orgId } = req.workspace!;
  const createdBy = (req as any).session?.userId || 'system';
  
  const category = await CategoryModel.create({
    ...req.body,
    orgId,
    createdBy,
  });
  
  res.status(201).json({ data: category });
});

// Helper endpoint to seed defaults (call this once after workspace creation)
router.post('/seed', async (req, res) => {
  const { orgId } = req.workspace!;
  await seedDefaultCategories(orgId);
  res.json({ message: 'Default categories seeded' });
});

export const categoryRoutes = router;