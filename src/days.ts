import { formatDate } from './format';

/** The local calendar day of a time: "YYYY-MM-DD". */
export function localDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "Today", "Yesterday", or the date, for a local day from `localDay`. */
export function dayLabel(day: string): string {
  const today = new Date();
  if (day === localDay(today)) return 'Today';
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (day === localDay(yesterday)) return 'Yesterday';
  return formatDate(`${day}T12:00:00`);
}

/** Groups items (already newest first) by the local day of `at`: [YYYY-MM-DD, items][]. */
export function byDay<T extends { at: string }>(items: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = localDay(new Date(item.at));
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups];
}
