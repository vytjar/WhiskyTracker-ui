/**
 * Chart colours for the stores on one product page. Stores take categorical slots in code order,
 * so a store keeps its colour in the list and the chart on that page. Only the first three slots
 * stay distinguishable in every pairing (incl. colour-blind readers), so beyond three the legend
 * highlight and the table view carry identity too.
 */
export function storeColors(codes: Iterable<string>): Map<string, string> {
  const sorted = [...new Set(codes)].sort();
  return new Map(sorted.map((code, i) => [code, `var(--series-${(i % 8) + 1})`]));
}
