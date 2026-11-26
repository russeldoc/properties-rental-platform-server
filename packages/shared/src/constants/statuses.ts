export const INVOICE_STATUSES = ['draft', 'issued', 'partial', 'paid', 'void'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const PAYMENT_STATUSES = ['completed', 'reversed'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const CASH_STATUSES = ['with_collector', 'handed_over'] as const;
export type CashStatus = (typeof CASH_STATUSES)[number];

export const LEASE_STATUSES = ['draft', 'active', 'ended', 'terminated'] as const;
export type LeaseStatus = (typeof LEASE_STATUSES)[number];

export const UNIT_STATUSES = ['vacant', 'occupied', 'maintenance', 'reserved'] as const;
export type UnitStatus = (typeof UNIT_STATUSES)[number];

export const UNIT_TYPES = ['flat', 'shop', 'room', 'office', 'parking', 'rooftop', 'common'] as const;
export type UnitType = (typeof UNIT_TYPES)[number];

export const UNIT_TYPES_THAT_COUNT = ['flat', 'shop', 'room', 'office'] as const;

export function countsAsUnit(type: UnitType): boolean {
  return (UNIT_TYPES_THAT_COUNT as readonly string[]).includes(type);
}