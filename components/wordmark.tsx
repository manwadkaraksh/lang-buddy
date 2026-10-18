import Link from "next/link";
import { cn } from "@/lib/utils";

export function Wordmark({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 whitespace-nowrap rounded-full text-[1.4rem] font-extrabold tracking-[-0.04em] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
        className,
      )}
    >
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-brand-foreground">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M7.5 13.5c1.2 2.3 7.8 2.3 9 0" />
        </svg>
      </span>
      {/* On very narrow phones only the round mark shows, so the top bar keeps one row. */}
      <span className="max-[359px]:sr-only">langbuddy</span>
    </Link>
  );
}
