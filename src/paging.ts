// The API rejects pages outside 1..10,000 with a 400 (see `page` in the contract).
const MAX_PAGE = 10_000;

/** A positive integer page from the URL; anything else is page 1. */
export function parsePage(raw: string | null): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= MAX_PAGE ? n : 1;
}
