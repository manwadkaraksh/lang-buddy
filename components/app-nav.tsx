"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dumbbell, GraduationCap, Home, Library, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// Five tabs (PRD section 9), each with an icon and a text label.
const ITEMS = [
  { href: "/today", label: "Today", icon: Home },
  { href: "/learn", label: "Learn", icon: GraduationCap },
  { href: "/ask", label: "Ask", icon: MessageCircle },
  { href: "/practice", label: "Practice", icon: Dumbbell },
  { href: "/collection", label: "Collection", icon: Library },
] as const;

/** Sidebar on desktop (md+), bottom bar on phones. One list, two layouts. */
export function AppNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="shrink-0 border-t bg-surface pb-[env(safe-area-inset-bottom)] md:order-first md:w-56 md:overflow-y-auto md:border-r md:border-t-0 md:pb-0"
    >
      <ul className="flex px-1 pt-1 md:flex-col md:gap-1 md:p-3">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="flex-1 md:flex-none">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 break-words px-1 text-center text-xs font-medium text-ink-2",
                  "md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-full md:px-4 md:text-left md:text-sm",
                  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring transition-colors duration-200",
                  // The active tab is a heavier label in the brand colour plus a wash behind it: the icon on phones, the whole row on desktop.
                  // Other tabs light up on hover in the sidebar; the active one keeps its wash.
                  active ? "font-bold text-brand-ink md:bg-brand-wash" : "hover:text-ink md:hover:bg-secondary/50",
                )}
              >
                <span
                  className={cn(
                    "grid place-items-center rounded-full px-4 py-1 md:p-0",
                    active && "bg-brand-wash md:bg-transparent",
                  )}
                >
                  <Icon size={22} aria-hidden />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
