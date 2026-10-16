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

/** Sidebar on desktop (md+), fixed bottom bar on phones. One list, two layouts. */
export function AppNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-surface md:static md:order-first md:w-56 md:shrink-0 md:border-r md:border-t-0"
    >
      <ul className="flex md:flex-col md:gap-1 md:p-3">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="flex-1 md:flex-none">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-14 flex-col items-center justify-center gap-1 break-words px-1 text-center text-xs text-muted-foreground",
                  "md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-md md:px-3 md:text-left md:text-sm",
                  "hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring transition-colors duration-200",
                  active &&
                    // Bar + heavier text + aria-current: the active tab is not shown by colour alone.
                    "font-semibold text-ink before:absolute before:inset-x-4 before:top-0 before:h-[3px] before:rounded-full before:bg-senf md:bg-secondary md:before:inset-x-auto md:before:inset-y-2 md:before:left-0 md:before:h-auto md:before:w-[3px]",
                )}
              >
                <Icon size={22} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
