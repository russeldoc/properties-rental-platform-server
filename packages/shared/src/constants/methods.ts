export const PAYMENT_METHODS = [
  'cash',
  'bkash',
  'nagad',
  'rocket',
  'bank',
  'cheque',
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYOUT_METHODS = ['cash', 'bank', 'bkash'] as const;
export type PayoutMethod = (typeof PAYOUT_METHODS)[number];