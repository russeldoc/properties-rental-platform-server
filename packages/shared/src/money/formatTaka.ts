/**
 * Formats a whole-taka amount with the ৳ symbol and Bangladeshi grouping (lakh/crore).
 * Uses Bengali digits when locale is 'bn'.
 */

export function formatTaka(amount: number, locale: 'en' | 'bn' = 'en'): string {
  if (!Number.isInteger(amount)) {
    throw new Error('Amount must be an integer');
  }

  const isNegative = amount < 0;
  const str = Math.abs(amount).toString();

  // Manually implement Bangladeshi (lakh/crore) grouping
  // to bypass Node.js small-icu fallback to Western grouping.
  let formattedNumber: string;
  if (str.length <= 3) {
    formattedNumber = str;
  } else {
    const lastThree = str.slice(-3);
    const rest = str.slice(0, -3);
    const chunks: string[] = [];
    
    // Group the remaining digits in pairs from right to left
    for (let i = rest.length; i > 0; i -= 2) {
      chunks.unshift(rest.slice(Math.max(0, i - 2), i));
    }
    
    formattedNumber = chunks.join(',') + ',' + lastThree;
  }

  if (isNegative) {
    formattedNumber = '-' + formattedNumber;
  }

  // Convert Latin digits to Bengali digits if requested
  if (locale === 'bn') {
    const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    formattedNumber = formattedNumber.replace(/[0-9]/g, (d) => bengaliDigits[parseInt(d, 10)]);
  }

  // Explicitly prepend the Taka symbol for absolute consistency
  return `৳ ${formattedNumber}`;
}