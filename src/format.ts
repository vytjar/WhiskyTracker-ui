const priceFormat = new Intl.NumberFormat('lt-LT', { style: 'currency', currency: 'EUR' });
const litreFormat = new Intl.NumberFormat('lt-LT', { maximumFractionDigits: 2 });
const abvFormat = new Intl.NumberFormat('lt-LT', { maximumFractionDigits: 1 });
const dateFormat = new Intl.DateTimeFormat('lt-LT', { dateStyle: 'short' });
const dateTimeFormat = new Intl.DateTimeFormat('lt-LT', { dateStyle: 'short', timeStyle: 'short' });
const timeFormat = new Intl.DateTimeFormat('lt-LT', { timeStyle: 'short' });
const relativeFormat = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** Shelf price in EUR, e.g. "45,99 €". */
export function formatPrice(value: number): string {
  return priceFormat.format(value);
}

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function formatTime(ms: number): string {
  return timeFormat.format(new Date(ms));
}

export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

const units: [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
];

/** "3 hours ago", "yesterday", "just now". */
export function formatRelative(iso: string, now: number = Date.now()): string {
  const diff = new Date(iso).getTime() - now;
  for (const [unit, ms] of units) {
    // Truncate, so 59m40s is "59 minutes ago" rather than "60 minutes ago".
    if (Math.abs(diff) >= ms) return relativeFormat.format(Math.trunc(diff / ms), unit);
  }
  return 'just now';
}

/** Bottle size: "700 ml", "1 l", "1,75 l". */
export function formatVolume(ml: number): string {
  return ml >= 1000 ? `${litreFormat.format(ml / 1000)} l` : `${ml} ml`;
}

/** "12 yo · 700 ml · 40%" from whatever attributes are known. */
export function formatAttributes(p: {
  ageYears?: number | null;
  volumeMl?: number | null;
  abv?: number | null;
}): string {
  const parts: string[] = [];
  if (p.ageYears != null) parts.push(`${p.ageYears} yo`);
  if (p.volumeMl != null) parts.push(formatVolume(p.volumeMl));
  if (p.abv != null) parts.push(`${abvFormat.format(p.abv)}%`);
  return parts.join(' · ');
}
