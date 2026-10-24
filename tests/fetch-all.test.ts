import { describe, expect, it } from "vitest";
import { fetchAllRows } from "@/lib/supabase/fetch-all";

// A fake table that, like the data API, never returns more than 1,000 rows for one request.
const table = (size: number) => Array.from({ length: size }, (_, i) => ({ id: i }));
const page = (rows: { id: number }[], failAt?: number) => (from: number, to: number) => {
  const call = Math.floor(from / 1000);
  if (failAt === call) return Promise.resolve({ data: null, error: { code: "XX000" } });
  return Promise.resolve({ data: rows.slice(from, Math.min(to + 1, from + 1000)), error: null });
};

describe("fetchAllRows", () => {
  it("returns every row of a table bigger than one page", async () => {
    const { data, error } = await fetchAllRows(page(table(2500)));
    expect(error).toBeNull();
    expect(data).toHaveLength(2500);
    expect(data[2499].id).toBe(2499);
    expect(new Set(data.map((row) => row.id)).size).toBe(2500);
  });

  it("returns a small table in one request, and an empty one as an empty list", async () => {
    let calls = 0;
    const counting = (from: number, to: number) => {
      calls += 1;
      return page(table(40))(from, to);
    };
    expect((await fetchAllRows(counting)).data).toHaveLength(40);
    expect(calls).toBe(1);
    expect((await fetchAllRows(page([]))).data).toEqual([]);
  });

  it("asks again when a table has exactly one full page, and stops at the empty page", async () => {
    let calls = 0;
    const counting = (from: number, to: number) => {
      calls += 1;
      return page(table(1000))(from, to);
    };
    expect((await fetchAllRows(counting)).data).toHaveLength(1000);
    expect(calls).toBe(2);
  });

  it("returns what it has with the error when a later page fails", async () => {
    const { data, error } = await fetchAllRows(page(table(2500), 1));
    expect(error).toEqual({ code: "XX000" });
    expect(data).toHaveLength(1000);
  });
});
