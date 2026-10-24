"use client";

import { useCallback, useState } from "react";
import { windowCount, type WindowState } from "@/lib/collection/window";

/**
 * The first `size` of a list, and a way to open `size` more. `resetKey` stands for everything that changes which items
 * are in the list (search, filters, sort): when it changes the window goes back to one page. It is worked out while
 * rendering from the key, so no effect and no flash of the old window.
 */
export function useWindowedList<T>(items: readonly T[], resetKey: string, size: number) {
  const [state, setState] = useState<WindowState>({ key: resetKey, count: size });
  const count = windowCount(state, resetKey, size);
  const showMore = useCallback(() => setState({ key: resetKey, count: count + size }), [resetKey, count, size]);
  return { shown: items.slice(0, count), total: items.length, hasMore: count < items.length, showMore };
}
