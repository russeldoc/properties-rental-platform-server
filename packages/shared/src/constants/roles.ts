export const ROLES = ['admin', 'manager', 'accountant', 'collector', 'viewer'] as const;
export type Role = (typeof ROLES)[number];