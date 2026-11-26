
import type { Request, Response, NextFunction } from 'express';
import { paymentService } from './payment.service.js';

export class PaymentController {
  async collect(req: Request, res: Response, next: NextFunction) {
    try {
      const { data, statusCode } = await paymentService.collect(
        req,
        req.body
      );

      return res.status(statusCode).json({ data });
    } catch (error) {
      return next(error);
    }
  }

  async reverse(req: Request, res: Response, next: NextFunction) {
    try {
      const { orgId } = req.workspace!;
      const userId = (req as any).session?.userId;

      const result = await paymentService.reverse(
        orgId,
        req.params.id,
        req.body.reason,
        userId
      );

      return res.json({ data: result });
    } catch (error) {
      return next(error);
    }
  }

  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { orgId } = req.workspace!;
      const { tenantId, collectedBy } = req.query;

      const payments = await paymentService.getAll(orgId, {
        tenantId: tenantId as string,
        collectedBy: collectedBy as string,
      });

      return res.json({ data: payments });
    } catch (error) {
      return next(error);
    }
  }

  async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const { orgId } = req.workspace!;

      const payment = await paymentService.getOne(
        orgId,
        req.params.id
      );

      return res.json({ data: payment });
    } catch (error) {
      return next(error);
    }
  }
}

export const paymentController = new PaymentController();
