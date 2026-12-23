export type SupportedCurrency = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SGD';

const LOCALE_MAP: Record<SupportedCurrency, string> = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
  AED: 'en-AE',
  SGD: 'en-SG',
};

export function formatMoney(amountMajor: number, currency: SupportedCurrency = 'INR'): string {
  const safe = Number.isFinite(amountMajor) ? amountMajor : 0;
  return new Intl.NumberFormat(LOCALE_MAP[currency] || 'en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatCompactMoney(amountMajor: number, currency: SupportedCurrency = 'INR'): string {
  const safe = Number.isFinite(amountMajor) ? amountMajor : 0;
  return new Intl.NumberFormat(LOCALE_MAP[currency] || 'en-IN', {
    style: 'currency',
    currency,
    notation: Math.abs(safe) >= 100000 ? 'compact' : 'standard',
    maximumFractionDigits: Math.abs(safe) >= 100000 ? 1 : 0,
  }).format(safe);
}
