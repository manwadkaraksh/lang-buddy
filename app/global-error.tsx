"use client";

import "./globals.css";

/**
 * The last resort: shown only when the root layout itself fails, so it cannot rely on the app shell, the theme provider or the
 * font. It brings its own <html> and <body> and uses plain links, which work even when scripts do not.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground">
        <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center gap-6 px-4 py-8">
          <div className="space-y-3 rounded-lg border border-line bg-surface p-6">
            <h1 role="alert" className="text-title-lg">
              Something went wrong on our side
            </h1>
            <p className="text-ink-2">Your words and progress are safe. Try again in a moment.</p>
            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <button
                type="button"
                onClick={reset}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 py-2 text-base font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                Try again
              </button>
              {/* A plain link on purpose: it reloads the whole page, which is what a failed layout needs. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a
                href="/today"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-surface px-5 py-2 text-base font-semibold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                Back to Today
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
