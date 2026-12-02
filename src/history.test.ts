import { describe, expect, it } from 'vitest';
import type { Schemas } from './api/client';
import { hasNoChanges, toStepData } from './history';

const rimi = { code: 'rimi', name: 'Rimi' };
const iki = { code: 'iki', name: 'IKI' };
const t = (d: string) => `2026-11-${d}T00:00:00Z`;
const sec = (d: string) => Date.parse(t(d)) / 1000;

function listing(
  store: Schemas['StoreRef'],
  snaps: [string, number][],
  opts: { isActive?: boolean; lastSeen?: string } = {},
): Schemas['ListingHistory'] {
  return {
    listingId: store.code === 'rimi' ? 1 : 2,
    store,
    isActive: opts.isActive ?? true,
    lastSeenAt: t(opts.lastSeen ?? snaps.at(-1)![0]),
    snapshots: snaps.map(([d, price]) => ({ scrapedAt: t(d), price, inStock: true })),
  };
}

describe('toStepData', () => {
  it('aligns listings on shared x and holds each price until the next snapshot', () => {
    const data = toStepData(
      [
        listing(rimi, [
          ['01', 50],
          ['10', 45],
        ]),
        listing(iki, [['05', 48]], { isActive: false, lastSeen: '12' }),
      ],
      Date.parse(t('20')),
    );
    expect(data.xs).toEqual([sec('01'), sec('05'), sec('10'), sec('12'), sec('20')]);
    expect(data.series[0]!.values).toEqual([50, 50, 45, 45, 45]);
    // IKI starts on the 5th and stops at its last sighting.
    expect(data.series[1]!.values).toEqual([null, 48, 48, 48, null]);
  });

  it('skips listings without snapshots', () => {
    const empty = { ...listing(rimi, [['01', 1]]), snapshots: [] };
    expect(toStepData([empty]).series).toEqual([]);
  });
});

describe('hasNoChanges', () => {
  it('is true while every listing has at most one snapshot', () => {
    expect(hasNoChanges([listing(rimi, [['01', 50]])])).toBe(true);
    expect(
      hasNoChanges([
        listing(rimi, [
          ['01', 50],
          ['02', 49],
        ]),
      ]),
    ).toBe(false);
  });

  it('ignores snapshots where only stock changed', () => {
    const stockFlip = listing(rimi, [
      ['01', 50],
      ['02', 50],
    ]);
    stockFlip.snapshots[1]!.inStock = !stockFlip.snapshots[0]!.inStock;
    expect(hasNoChanges([stockFlip])).toBe(true);
  });
});
