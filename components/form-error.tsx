import { CircleAlert } from "lucide-react";

/**
 * Error message for forms. The live region stays mounted so screen readers
 * announce text the moment it appears. Icon, words and a dark edge carry the
 * meaning; red is reserved for the article "die" and green is the brand (PRD 9.1).
 */
export function FormError({ id, children }: { id?: string; children?: React.ReactNode }) {
  return (
    <div id={id} role="alert">
      {children && (
        <p className="flex items-start gap-2 rounded-md border-l-[3px] border-ink bg-secondary px-3 py-2 text-sm text-ink">
          <CircleAlert size={18} aria-hidden className="mt-0.5 shrink-0" />
          <span>{children}</span>
        </p>
      )}
    </div>
  );
}
