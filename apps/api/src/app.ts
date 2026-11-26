import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import rateLimit from 'express-rate-limit';
import { getEnv } from './config/env.js';
import { logger } from './lib/logger.js';
import { getAuth } from './auth/auth.js';
import { toNodeHandler } from 'better-auth/node';

// Middleware
import {
  requestContextMiddleware,
  sessionMiddleware,
  workspaceMiddleware,
  errorHandler,
} from './middleware/index.js';

// Routes
import { propertyRoutes } from './modules/properties/property.routes.js';
import { ownershipRoutes } from './modules/owners/ownership.routes.js'; // Note: renamed folder to 'ownerships' for consistency
import { unitRoutes } from './modules/units/unit.routes.js';
import { ownerRoutes } from './modules/owners/owner.routes.js';
import { tenantRoutes } from './modules/tenants/tenant.routes.js';
import { leaseRoutes } from './modules/tenants/lease.routes.js'; // Note: renamed folder to 'leases' for consistency
import { billTypeRoutes } from './modules/billing/billType.routes.js';
import { meterRoutes } from './modules/billing/meter.routes.js';
import { invoiceRoutes } from './modules/billing/invoice.routes.js';
import { paymentRoutes } from './modules/payments/payment.routes.js';
import { cashRoutes } from './modules/cash/cash.routes.js';
import { accountRoutes } from './modules/accounts/account.routes.js';
import { categoryRoutes } from './modules/accounts/category.routes.js';
import { expenseRoutes } from './modules/accounts/expense.routes.js';
import { payoutRoutes } from './modules/accounts/payout.routes.js';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { reportsRoutes } from './modules/reports/reports.routes.js';
import { internalRoutes } from './jobs/internal.routes.js';

export function createApp() {
  const env = getEnv();
  const app = express();

  // 1. Security
  app.use(helmet());
  app.use(cors({
    origin: env.TRUSTED_ORIGINS,
    credentials: true,
  }));
  app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    standardHeaders: true,
    legacyHeaders: false,
  }));

  // 2. Better Auth MUST come before express.json()
  const auth = getAuth();
  app.all('/api/auth/*', toNodeHandler(auth));

  // 3. Body parser
  app.use(express.json({ limit: '1mb' }));

  // 4. Logging & Request Context
  app.use(pinoHttp({ logger }));
  app.use(requestContextMiddleware);

  // 5. Health check (no auth required)
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // 6. Internal Cron Jobs (NO session/workspace middleware)
  app.use('/internal/jobs', internalRoutes);

  // 7. Protected API routes
  app.use('/api/v1', sessionMiddleware, workspaceMiddleware, apiRouter());

  // 8. Error handler (must be last)
  app.use(errorHandler);

  return app;
}

function apiRouter() {
  const router = express.Router();

  // Mount routes
  router.use('/properties', propertyRoutes);
  router.use('/properties', ownershipRoutes); // <-- FIXED: Now correctly maps to /properties/:propertyId/ownerships
  router.use('/units', unitRoutes);
  router.use('/owners', ownerRoutes);
  router.use('/tenants', tenantRoutes);
  router.use('/leases', leaseRoutes);
  router.use('/bill-types', billTypeRoutes);
  router.use('/billing', meterRoutes);
  router.use('/invoices', invoiceRoutes);
  router.use('/payments', paymentRoutes);
  router.use('/cash', cashRoutes);
  router.use('/accounts', accountRoutes);
  router.use('/categories', categoryRoutes);
  router.use('/expenses', expenseRoutes);
  router.use('/payouts', payoutRoutes);
  router.use('/dashboard', dashboardRoutes);
  router.use('/reports', reportsRoutes);

  // Placeholder endpoint
  router.get('/me', (req, res) => {
    res.json({
      user: req.session,
      workspace: req.workspace,
    });
  });

  return router;
}