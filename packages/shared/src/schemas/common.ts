import { z } from 'zod';

export const objectIdSchema = z.string().min(1);

export const phoneSchema = z
  .string()
  .regex(/^\+8801[3-9]\d{8}$/, 'Must be a valid Bangladeshi phone (+8801XXXXXXXXX)');

export const periodSchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/, 'Must be YYYY-MM');

export const takaSchema = z
  .number()
  .int('Must be whole taka')
  .nonnegative('Must be non-negative');

export const percentSchema = z
  .number()
  .min(0, 'Must be >= 0')
  .max(100, 'Must be <= 100');