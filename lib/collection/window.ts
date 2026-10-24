// Showing a long list a page at a time. Search, filters and sorting always run on the whole list first; only then is the
// result cut to the first N. So a word that is the 150th in the list still turns up when it is searched for.

/** How many items fit a first screen: more on a wide screen, fewer on a phone. */
export const WINDOW_SIZE = { desktop: 60, phone: 30 } as const;

export type WindowState = { key: string; count: number };

/**
 * How many items to show now. A new key (the search, a filter or the sort changed) starts again at one page; the same key
 * keeps what the learner has already opened, and never fewer than one page.
 */
export function windowCount(state: WindowState, key: string, size: number): number {
  return state.key === key ? Math.max(state.count, size) : size;
}

/** The text above "Show more": "Showing 60 of 214 words". Nothing when everything is already shown. */
export function windowStatus(shown: number, total: number, noun: { one: string; many: string }): string | null {
  if (shown >= total) return null;
  return `Showing ${shown.toLocaleString("en")} of ${total.toLocaleString("en")} ${total === 1 ? noun.one : noun.many}`;
}
