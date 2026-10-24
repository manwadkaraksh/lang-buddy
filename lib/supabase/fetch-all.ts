/**
 * The data API returns at most 1,000 rows for one query, and it does so silently: a learner with 1,100 saved words
 * would get 1,000 and no error. `fetchAllRows` asks for one page at a time until a page comes back short, so a list is
 * never cut off. The query must have a stable order (a unique column last), or rows can repeat or go missing between pages.
 */
export const PAGE_SIZE = 1000;

type Page<T> = PromiseLike<{ data: T[] | null; error: { code?: string; message?: string } | null }>;

export async function fetchAllRows<T>(
  page: (from: number, to: number) => Page<T>,
  pageSize = PAGE_SIZE,
): Promise<{ data: T[]; error: { code?: string; message?: string } | null }> {
  const rows: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await page(from, from + pageSize - 1);
    if (error) return { data: rows, error };
    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < pageSize) return { data: rows, error: null };
  }
}
