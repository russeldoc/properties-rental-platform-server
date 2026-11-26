export const ROLES = ['admin', 'manager', 'accountant', 'collector', 'viewer'] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = [
  'workspace:manage',
  'staff:manage',
  'owner:write',
  'owner:read',
  'property:write',
  'tenant:write',
  'lease:write',
  'invoice:create',
  'payment:collect',
  'payment:reverse',
  'invoice:void',
  'cash:confirm',
  'payout:record',
  'expense:write',
  'account:manage',
  'maintenance:raise',
  'maintenance:manage',
  'report:view',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/**
 * Map from permission to the roles that have it.
 * This is the single source of truth for authorization.
 */
export const PERMISSION_MAP: Record<Permission, Role[]> = {
  'workspace:manage': ['admin'],
  'staff:manage': ['admin'],
  'owner:write': ['admin'],
  'owner:read': ['admin', 'manager', 'accountant', 'viewer'],
  'property:write': ['admin', 'manager'],
  'tenant:write': ['admin', 'manager'],
  'lease:write': ['admin', 'manager'],
  'invoice:create': ['admin', 'manager', 'accountant'],
  'payment:collect': ['admin', 'manager', 'accountant', 'collector'],
  'payment:reverse': ['admin', 'accountant'],
  'invoice:void': ['admin', 'accountant'],
  'cash:confirm': ['admin', 'accountant'],
  'payout:record': ['admin', 'accountant'],
  'expense:write': ['admin', 'accountant'],
  'account:manage': ['admin', 'accountant'],
  'maintenance:raise': ['admin', 'manager', 'collector'],
  'maintenance:manage': ['admin', 'manager'],
  'report:view': ['admin', 'manager', 'accountant', 'viewer'],
};

/**
 * Check if a role has a permission.
 */
export function hasPermission(role: Role, permission: Permission): boolean {
  return PERMISSION_MAP[permission].includes(role);
}

/**
 * Get all permissions for a role.
 */
export function getPermissionsForRole(role: Role): Permission[] {
  return PERMISSIONS.filter((p) => PERMISSION_MAP[p].includes(role));
}