"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Inbox, LayoutGrid, TrendingDown, Users } from "lucide-react";
import { FOCUS } from "@/components/admin/styles";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutGrid },
  { href: "/admin/learners", label: "Learners", icon: Users },
  { href: "/admin/lessons", label: "Lesson drop-off", icon: TrendingDown },
  { href: "/admin/feedback", label: "Feedback", icon: Inbox },
] as const;

/**
 * The admin sections: a column on the left from md, a row of pills that scrolls sideways on phones. The current section is bolder and has
 * a wash behind it, and is marked for screen readers. Feedback shows how many messages are new.
 */
export function AdminSidebar({ newFeedback, preview = "" }: { newFeedback: number; preview?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin sections" className="relative shrink-0 border-b border-[var(--a-line)] bg-[var(--a-surface)] md:w-56 md:border-b-0 md:border-r">
      <ul className="relative flex gap-1 overflow-x-auto px-3 py-2 md:flex-col md:overflow-visible md:px-3 md:py-4">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const current = preview ? `${preview}${href.slice("/admin".length)}` : href;
          const isCurrent = href === "/admin" ? pathname === current : pathname.startsWith(current);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={current}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-full px-4 text-[0.95rem]",
                  FOCUS,
                  isCurrent
                    ? "bg-[var(--a-teal-wash)] font-bold text-[var(--a-teal-ink)]"
                    : "font-medium text-[var(--a-ink)] hover:bg-[var(--a-subtle)]",
                )}
              >
                <Icon size={18} aria-hidden />
                <span className="whitespace-nowrap">{label}</span>
                {href === "/admin/feedback" && newFeedback > 0 && (
                  <span className="ml-auto grid min-w-6 place-items-center rounded-full bg-[var(--a-teal)] px-1.5 text-xs font-bold text-[var(--a-on-teal)]">
                    {newFeedback}
                    <span className="sr-only"> new</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
