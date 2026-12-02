import type { Schemas } from './api/client';

export interface StepSeries {
  listingId: number;
  store: Schemas['StoreRef'];
  /** One value per x; null where the listing wasn't tracked (before first seen / after it went away). */
  values: (number | null)[];
}

export interface StepData {
  /** Unix seconds, ascending. */
  xs: number[];
  series: StepSeries[];
}

const toSec = (iso: string) => Math.floor(Date.parse(iso) / 1000);

/**
 * Turns per-listing snapshots (written only when price or stock changes) into aligned step
 * series for the chart. Each price holds until the next snapshot; an active listing extends
 * to `now`, an inactive one ends at its `lastSeenAt`.
 */
export function toStepData(
  listings: Schemas['ListingHistory'][],
  now: number = Date.now(),
): StepData {
  const nowSec = Math.floor(now / 1000);
  const tracks = listings
    .filter((l) => l.snapshots.length > 0)
    .map((l) => {
      const points = l.snapshots
        .map((s) => ({ x: toSec(s.scrapedAt), price: s.price }))
        .sort((a, b) => a.x - b.x);
      const end = l.isActive ? Math.max(nowSec, toSec(l.lastSeenAt)) : toSec(l.lastSeenAt);
      return { listing: l, points, end: Math.max(end, points.at(-1)!.x) };
    });

  const xSet = new Set<number>();
  for (const t of tracks) {
    for (const p of t.points) xSet.add(p.x);
    xSet.add(t.end);
  }
  const xs = [...xSet].sort((a, b) => a - b);

  const series = tracks.map(({ listing, points, end }) => {
    let i = -1;
    const values = xs.map((x) => {
      while (i + 1 < points.length && points[i + 1]!.x <= x) i++;
      if (i < 0 || x > end) return null;
      return points[i]!.price;
    });
    return { listingId: listing.listingId, store: listing.store, values };
  });

  return { xs, series };
}

/**
 * True when no listing's shelf price has changed since tracking started. Snapshots are also
 * written on stock changes, so compare prices rather than count snapshots.
 */
export function hasNoChanges(listings: Schemas['ListingHistory'][]): boolean {
  return listings.every((l) => l.snapshots.every((s) => s.price === l.snapshots[0]!.price));
}
