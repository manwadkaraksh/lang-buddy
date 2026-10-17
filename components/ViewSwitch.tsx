import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * A segmented switch between two views of one tab (Chat | Translator, Words | Notes).
 * Each view is a link to `basePath?view=id`, so the choice survives a reload and Back works.
 * `param` names the query parameter (default "view") and `params` keeps others, such as the
 * outer view when this switch is nested inside it.
 */
export function ViewSwitch({
  label,
  basePath,
  views,
  current,
  param = "view",
  params,
}: {
  label: string;
  basePath: string;
  views: readonly { id: string; label: string }[];
  current: string;
  param?: string;
  params?: Record<string, string>;
}) {
  return (
    <nav aria-label={label} className="inline-flex rounded-md bg-secondary p-1">
      {views.map(({ id, label: viewLabel }) => (
        <Link
          key={id}
          href={`${basePath}?${new URLSearchParams({ ...params, [param]: id }).toString()}`}
          aria-current={current === id ? "page" : undefined}
          className={cn(
            "flex min-h-11 min-w-24 items-center justify-center rounded-md px-4 text-sm font-medium text-ink-2 transition-colors duration-200",
            "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
            // Selected view: fill + semibold + Senf underline (not fill alone).
            current === id &&
              "bg-surface font-semibold text-ink underline decoration-senf decoration-[3px] underline-offset-8",
          )}
        >
          {viewLabel}
        </Link>
      ))}
    </nav>
  );
}
