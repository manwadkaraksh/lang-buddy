"use client";

import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { PageContainer } from "@/components/PageContainer";
import { Button } from "@/components/ui/button";

/**
 * Shown when a signed-in page fails while it is being built or used. It sits inside the app shell, so the navigation and the
 * account menu (with Send feedback) are still there. Next.js writes the error to the server log; error tracking will hook in here.
 */
export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <PageContainer className="max-w-xl space-y-6">
      <div className="space-y-3 rounded-lg border border-line bg-surface p-6">
        <CircleAlert aria-hidden className="size-8 text-ink-2" />
        <h1 role="alert" className="font-german text-title-lg">
          Something went wrong on our side
        </h1>
        <p className="text-ink-2">
          Your words and progress are safe. Try again, and if it keeps happening, please tell me with <strong>Send feedback</strong> in
          the account menu at the top right.
        </p>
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
