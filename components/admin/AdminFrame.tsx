import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { FOCUS } from "@/components/admin/styles";
import { ThemeToggle } from "@/components/admin/ThemeToggle";
import { Wordmark } from "@/components/wordmark";

/**
 * The admin frame: a header (wordmark, "Admin", theme, back to the app), the sections beside the page, and one scrolling area. It fills
 * the screen height, so only the page content scrolls. The `admin-theme` class carries the admin palette.
 */
export function AdminFrame({ newFeedback, preview = "", children }: { newFeedback: number; preview?: string; children: React.ReactNode }) {
  return (
    <div className="admin-theme flex h-dvh flex-col overflow-hidden">
      <a
        href="#admin-main"
        className="sr-only z-50 rounded-md bg-[var(--a-surface)] px-4 py-3 focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        Skip to content
      </a>
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-[var(--a-line)] bg-[var(--a-surface)] px-4 md:px-6">
        <Wordmark href={preview || "/admin"} className="shrink-0" />
        <span aria-hidden className="h-5 w-px bg-[var(--a-line)] max-sm:hidden" />
        <span className="text-sm font-semibold text-[var(--a-ink-2)] max-sm:sr-only">Admin</span>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/today"
            className={`flex min-h-11 items-center gap-2 rounded-full border border-[var(--a-line)] px-4 text-sm font-semibold hover:bg-[var(--a-subtle)] ${FOCUS}`}
          >
            <ArrowLeft size={16} aria-hidden />
            <span className="max-sm:sr-only">Back to the app</span>
          </Link>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <AdminSidebar newFeedback={newFeedback} preview={preview} />
        <main id="admin-main" tabIndex={-1} className="relative min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden outline-none">
          <div className="mx-auto w-full max-w-[96rem] px-4 py-6 md:px-8 md:py-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
