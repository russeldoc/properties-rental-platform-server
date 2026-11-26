/**
 * Returns the current billing period (YYYY-MM) in Asia/Dhaka timezone.
 */
export function currentPeriod(now: Date = new Date()): string {
  const dhaka = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
  }).format(now);
  return dhaka; // "2026-11"
}

/**
 * Adds months to a period string.
 */
export function addPeriods(period: string, months: number): string {
  const [year, month] = period.split('-').map(Number);
  const date = new Date(year, month - 1 + months, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}