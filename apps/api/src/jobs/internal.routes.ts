import { Router, Request, Response } from 'express';
import { invoiceGenerationService } from './invoiceGeneration.service.js';
import { getEnv } from '../config/env.js';

const router = Router();

// Middleware to protect internal cron endpoints
function requireCronSecret(req: Request, res: Response, next: Function) {
  const env = getEnv();
  const providedSecret = req.headers['x-cron-secret'] as string;
  
  if (!env.CRON_SECRET) {
    return res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'CRON_SECRET not configured' } });
  }
  
  if (providedSecret !== env.CRON_SECRET) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid cron secret' } });
  }
  
  next();
}

router.post('/invoice-generation', requireCronSecret, async (req, res) => {
  const { orgId } = req.body;
  
  if (!orgId) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'orgId is required in body' } });
  }

  try {
    const result = await invoiceGenerationService.run(orgId);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(500).json({ 
      error: { 
        code: 'JOB_FAILED', 
        message: error.message || 'Failed to run invoice generation' 
      } 
    });
  }
});

export const internalRoutes = router;