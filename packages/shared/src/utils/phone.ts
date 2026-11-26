/**
 * Normalizes a Bangladeshi phone number to +8801XXXXXXXXX format.
 * Accepts: 01XXXXXXXXX, 8801XXXXXXXXX, +8801XXXXXXXXX
 */
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  
  if (digits.startsWith('880') && digits.length === 13) {
    return `+${digits}`;
  }
  if (digits.startsWith('0') && digits.length === 11) {
    return `+880${digits.slice(1)}`;
  }
  if (digits.startsWith('880') && digits.length === 13) {
    return `+${digits}`;
  }
  
  throw new Error(`Invalid Bangladeshi phone: ${phone}`);
}

export function isValidPhone(phone: string): boolean {
  try {
    normalizePhone(phone);
    return true;
  } catch {
    return false;
  }
}