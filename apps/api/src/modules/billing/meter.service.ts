import { MeterModel } from './meter.model.js';
import { MeterReadingModel } from './meterReading.model.js';
import { AppError } from '../../middleware/errorHandler.js';
import { roundTaka } from '@rental/shared';

export class MeterService {
  async createMeter(orgId: string, createdBy: string, data: any) {
    return MeterModel.create({
      ...data,
      orgId,
      createdBy,
    });
  }

  async getMeters(orgId: string, unitId?: string) {
    const query: any = { orgId };
    if (unitId) query.unitId = unitId;
    return MeterModel.find(query).sort({ type: 1 }).lean();
  }

  async addReading(orgId: string, createdBy: string, data: any) {
    // Check for duplicate reading
    const existing = await MeterReadingModel.findOne({
      orgId,
      meterId: data.meterId,
      period: data.period,
    }).lean();

    if (existing) {
      throw new AppError('READING_EXISTS', 'A reading for this meter and period already exists', 409);
    }

    // Get previous reading to validate current reading
    const previousReading = await MeterReadingModel.findOne({
      orgId,
      meterId: data.meterId,
    })
      .sort({ period: -1 })
      .lean();

    if (previousReading && data.currentReading < previousReading.currentReading) {
      throw new AppError(
        'READING_DECREASED',
        `Current reading (${data.currentReading}) cannot be less than previous reading (${previousReading.currentReading})`,
        400
      );
    }

    const unitsUsed = data.currentReading - (previousReading?.currentReading || 0);
    const amount = roundTaka(unitsUsed * data.rate);

    return MeterReadingModel.create({
      meterId: data.meterId,
      unitId: data.unitId,
      period: data.period,
      previousReading: previousReading?.currentReading || 0,
      currentReading: data.currentReading,
      unitsUsed,
      rate: data.rate,
      amount,
      readBy: createdBy,
      orgId,
      createdBy,
    });
  }

  async getReadings(orgId: string, filters?: { unitId?: string; period?: string }) {
    const query: any = { orgId };
    if (filters?.unitId) query.unitId = filters.unitId;
    if (filters?.period) query.period = filters.period;
    return MeterReadingModel.find(query).sort({ period: -1, readAt: -1 }).lean();
  }
}

export const meterService = new MeterService();