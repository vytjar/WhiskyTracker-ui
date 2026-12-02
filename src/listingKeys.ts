export interface ListingKey {
  /** CSS colour for the list and the chart, e.g. `var(--series-2)`. */
  color: string;
  /** Store name, told apart when one store has more than one listing of this product. */
  label: string;
}

interface ListingLike {
  id: number;
  store: { code: string; name: string };
  isActive: boolean;
}

/**
 * Colour and label per listing on one product page, keyed by listing id: a store can list the
 * same bottle twice (relisted, or two matched listings), and each listing is its own line.
 * Slots go in store-code order, active listings first. Only the first three slots stay
 * distinguishable in every pairing (incl. colour-blind readers), so the label, the legend
 * highlight and the table view carry identity too.
 */
export function listingKeys(listings: ListingLike[]): Map<number, ListingKey> {
  const sorted = [...listings].sort(
    (a, b) =>
      a.store.code.localeCompare(b.store.code) ||
      Number(b.isActive) - Number(a.isActive) ||
      a.id - b.id,
  );
  const perStore = new Map<string, number>();
  for (const l of sorted) perStore.set(l.store.code, (perStore.get(l.store.code) ?? 0) + 1);

  const activeSeen = new Map<string, number>();
  return new Map(
    sorted.map((l, i) => {
      let label = l.store.name;
      if (perStore.get(l.store.code)! > 1) {
        if (!l.isActive) label += ' (no longer listed)';
        else {
          const n = (activeSeen.get(l.store.code) ?? 0) + 1;
          activeSeen.set(l.store.code, n);
          if (n > 1) label += ` (${n})`;
        }
      }
      return [l.id, { color: `var(--series-${(i % 8) + 1})`, label }];
    }),
  );
}
