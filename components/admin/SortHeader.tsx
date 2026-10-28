import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { FOCUS, TH } from "@/components/admin/styles";
import { cn } from "@/lib/utils";

/**
 * A column heading that sorts the table. It is a link (the sort lives in the URL), says which way the column is sorted, and is announced
 * to screen readers through aria-sort.
 */
export function SortHeader({
  label,
  href,
  direction,
  align = "left",
  className,
}: {
  label: string;
  href: string;
  /** The way this column is sorted now, or null when the table is sorted by another column. */
  direction: "asc" | "desc" | null;
  align?: "left" | "right";
  className?: string;
}) {
  const Icon = direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <th
      scope="col"
      aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : undefined}
      className={cn(TH, align === "right" && "text-right", className)}
    >
      <Link
        href={href}
        className={cn("inline-flex min-h-11 items-center gap-1 rounded-md uppercase", align === "right" && "flex-row-reverse", FOCUS, direction ? "text-[var(--a-ink)]" : "")}
      >
        {label}
        <Icon size={12} aria-hidden className={direction ? "" : "opacity-50"} />
      </Link>
    </th>
  );
}
