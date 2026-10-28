import Link from "next/link";
import { BUTTON_OUTLINE, FOCUS } from "@/components/admin/styles";
import { cn } from "@/lib/utils";

/** "Showing 1-10 of 38 learners" with Previous and Next. A button with nowhere to go is shown dimmed and is not a link. */
export function Pagination({
  from,
  to,
  total,
  noun,
  page,
  pages,
  hrefFor,
}: {
  from: number;
  to: number;
  total: number;
  noun: string;
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--a-line)] px-4 py-3">
      <p className="text-sm text-[var(--a-ink-2)]">
        Showing {from}-{to} of {total} {noun}
      </p>
      <nav aria-label="Pages" className="flex gap-2">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className={cn(BUTTON_OUTLINE, FOCUS)}>
            Previous
          </Link>
        ) : (
          <span aria-disabled="true" className={cn(BUTTON_OUTLINE, "cursor-not-allowed opacity-50")}>
            Previous
          </span>
        )}
        {page < pages ? (
          <Link href={hrefFor(page + 1)} className={cn(BUTTON_OUTLINE, FOCUS)}>
            Next
          </Link>
        ) : (
          <span aria-disabled="true" className={cn(BUTTON_OUTLINE, "cursor-not-allowed opacity-50")}>
            Next
          </span>
        )}
      </nav>
    </div>
  );
}
