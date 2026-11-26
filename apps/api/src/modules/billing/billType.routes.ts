import { Router } from 'express';
import { BillTypeModel } from './billType.model.js';

const router = Router();

router.get('/', async (req, res) => {
  const { orgId } = req.workspace!;
  const billTypes = await BillTypeModel.find({ orgId, isActive: true }).sort({ name: 1 }).lean();
  res.json({ data: billTypes });
});

router.post('/', async (req, res) => {
  const { orgId } = req.workspace!;
  const { name, kind, isMetered, defaultRate } = req.body;
  
  const billType = await BillTypeModel.create({
    orgId,
    name,
    kind,
    isMetered: isMetered || false,
    defaultRate,
  });
  
  res.status(201).json({ data: billType });
});

export const billTypeRoutes = router;