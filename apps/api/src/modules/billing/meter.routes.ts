import { Router } from 'express';
import { meterService } from './meter.service.js';

const router = Router();

// Meters
router.get('/meters', async (req, res) => {
  const { orgId } = req.workspace!;
  const { unitId } = req.query;
  const meters = await meterService.getMeters(orgId, unitId as string);
  res.json({ data: meters });
});

router.post('/meters', async (req, res) => {
  const { orgId } = req.workspace!;
  const createdBy = (req as any).session?.userId || 'system';
  const meter = await meterService.createMeter(orgId, createdBy, req.body);
  res.status(201).json({ data: meter });
});

// Meter Readings
router.get('/meter-readings', async (req, res) => {
  const { orgId } = req.workspace!;
  const { unitId, period } = req.query;
  const readings = await meterService.getReadings(orgId, {
    unitId: unitId as string,
    period: period as string,
  });
  res.json({ data: readings });
});

router.post('/meter-readings', async (req, res) => {
  const { orgId } = req.workspace!;
  const createdBy = (req as any).session?.userId || 'system';
  const reading = await meterService.addReading(orgId, createdBy, req.body);
  res.status(201).json({ data: reading });
});

export const meterRoutes = router;