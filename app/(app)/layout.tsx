import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen } from "lucide-react";
import { requireProfile } from "@/lib/profile/queries";
import { createClient } from "@/lib/supabase/server";
import { getSavedMarks } from "@/lib/words/saved-forms";
import { AppToaster } from "@/components/AppToaster";
import { SavedWordsProvider } from "@/components/SavedWordsProvider";
import { WordCardHost } from "@/components/WordCardHost";
import { AppNav } from "@/components/app-nav";
import { LogoutButton } from "@/components/logout-button";
import { Wordmark } from "@/components/wordmark";
import { ThemeSwitcher } from "@/components/theme-switcher";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile();
  // No name yet means onboarding is not finished.
  if (!profile?.display_name) redirect("/onboarding");
  const savedMarks = await getSavedMarks(await createClient());

  return (
    <SavedWordsProvider initialForms={savedMarks.forms} initialEntryIds={savedMarks.entryIds}>
      <WordCardHost>
        <div className="flex min-h-svh flex-col">
          <a
            href="#main"
            className="sr-only z-50 rounded-md bg-surface px-4 py-3 focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            Skip to content
          </a>
          <header className="flex min-h-14 flex-wrap items-center gap-x-3 border-b bg-surface px-4 py-1">
            <Wordmark href="/today" />
            <div className="ml-auto flex items-center gap-1">
              {/* Named "Dictionary" with a book, not a magnifier, so it is not mistaken for searching the app. */}
              <Link
                href="/dictionary"
                className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                <BookOpen size={18} aria-hidden />
                Dictionary
              </Link>
              <span className="hidden text-sm text-muted-foreground sm:inline">{profile.display_name}</span>
              <ThemeSwitcher />
              <LogoutButton />
            </div>
          </header>
          <div className="flex flex-1">
            {/* main comes first in the DOM so Tab reaches the page before the bottom bar;
                the sidebar is moved back to the left on desktop with md:order-first. */}
            <main id="main" tabIndex={-1} className="flex-1 p-4 pb-32 outline-none md:p-8 md:pb-8">
              {children}
            </main>
            <AppNav />
          </div>
        </div>
      </WordCardHost>
      <AppToaster />
    </SavedWordsProvider>
  );
}
