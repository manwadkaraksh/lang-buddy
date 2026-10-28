import { daysSince } from "@/lib/admin/learners";

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const formatDate = (iso: string) => DATE.format(new Date(iso));

/** "today", "yesterday" or "12 days ago": how long ago something happened. */
export function formatAgo(iso: string, now: Date): string {
  const days = daysSince(iso, now);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

export const formatEur = (value: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" }).format(value);

export const formatNumber = (value: number) => new Intl.NumberFormat("en-GB").format(value);
