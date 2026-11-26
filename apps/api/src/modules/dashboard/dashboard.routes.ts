import { Router } from 'express';
import { dashboardService } from './dashboard.service.js';

const router = Router();

router.get('/summary', async (req, res) => {
  const { orgId } = req.workspace!;
  const summary = await dashboardService.getSummary(orgId);
  res.json({ data: summary });
});

export const dashboardRoutes = router;