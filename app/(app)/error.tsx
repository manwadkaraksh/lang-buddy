"use client";

import { useEffect } from "react";
import Link from "next/link";
import * as Sentry from "@sentry/nextjs";
import { CircleAlert } from "lucide-react";
import { PageContainer } from "@/components/PageContainer";
import { Button } from "@/components/ui/button";

/**
 * Shown when a signed-in page fails while it is being built or used. It sits inside the app shell, so the navigation and the
 * account menu (with Send feedback) are still there. The error is reported to error tracking (scrubbed, see lib/sentry).
 */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // An error with a digest happened on the server, which has already reported it with its real message; the browser only has a
    // redacted copy, so reporting it again would count every crash twice.
    if (!error.digest) Sentry.captureException(error);
  }, [error]);

  return (
    <PageContainer className="max-w-xl space-y-6">
      <div className="space-y-3 rounded-lg border border-line bg-surface p-6">
        <CircleAlert aria-hidden className="size-8 text-ink-2" />
        {/* The live region wraps the heading, so announcing the error does not strip the heading of its role. */}
        <div role="alert" className="space-y-3">
          <h1 className="font-german text-title-lg">Something went wrong on our side</h1>
          <p className="text-ink-2">
            Your words and progress are safe. Try again, and if it keeps happening, please tell me with <strong>Send feedback</strong> in
            the account menu at the top right.
          </p>
        </div>
        <div className="flex flex-col gap-2 pt-2 sm:flex-row">
          <Button type="button" onClick={reset}>
            Try again
          </Button>
          <Button asChild variant="outline">
            <Link href="/today">Back to Today</Link>
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}
