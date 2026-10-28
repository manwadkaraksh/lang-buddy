import Link from "next/link";
import { BookOpen } from "lucide-react";
import { AccountMenu } from "@/components/AccountMenu";
import { AppNav } from "@/components/app-nav";
import { Wordmark } from "@/components/wordmark";

/**
 * The frame of every signed-in screen. The app fills the screen: top bar and navigation keep their
 * size and only <main> scrolls. That keeps the bottom bar in place on phones and lets a page pin
 * things (like the chat box) to the bottom.
 */
export function AppShell({ name, isAdmin = false, children }: { name: string; isAdmin?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-surface px-4 py-3 focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        Skip to content
      </a>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-surface px-4">
        <Wordmark href="/today" className="min-w-0" />
        <div className="ml-auto flex items-center gap-1">
          {/* Named "Dictionary" with a book, not a magnifier, so it is not mistaken for searching the app. */}
          <Link
            href="/dictionary"
            className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <BookOpen size={18} aria-hidden />
            Dictionary
          </Link>
          <AccountMenu name={name} isAdmin={isAdmin} />
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* main comes first in the DOM so Tab reaches the page before the bottom bar;
            the sidebar is moved back to the left on desktop with md:order-first. */}
        {/* relative: absolutely positioned content (screen-reader-only labels) must scroll inside main, not stretch the window. */}
        <main id="main" tabIndex={-1} className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden outline-none">
          {children}
        </main>
        <AppNav />
      </div>
    </div>
  );
}
