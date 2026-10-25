import { redirect } from "next/navigation";
import * as Sentry from "@sentry/nextjs";
import { requireProfile } from "@/lib/profile/queries";
import { createClient } from "@/lib/supabase/server";
import { getSavedMarks } from "@/lib/words/saved-forms";
import { AppShell } from "@/components/AppShell";
import { AppToaster } from "@/components/AppToaster";
import { SavedWordsProvider } from "@/components/SavedWordsProvider";
import { SentryUser } from "@/components/SentryUser";
import { TimezoneSync } from "@/components/TimezoneSync";
import { WordCardHost } from "@/components/WordCardHost";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireProfile();
  // Errors on the server and in the browser are tagged with the account id only, never an email or a name.
  Sentry.setUser({ id: user.id });
  // No name yet means onboarding is not finished.
  if (!profile?.display_name) redirect("/onboarding");
  const savedMarks = await getSavedMarks(await createClient());

  return (
    <SavedWordsProvider initialForms={savedMarks.forms} initialEntryIds={savedMarks.entryIds}>
      {/* First, so the account id is set before any error page reports an error. */}
      <SentryUser id={user.id} />
      <WordCardHost>
        <AppShell name={profile.display_name}>{children}</AppShell>
      </WordCardHost>
      <AppToaster />
      <TimezoneSync />
    </SavedWordsProvider>
  );
}
