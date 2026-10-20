import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/profile/queries";
import { createClient } from "@/lib/supabase/server";
import { getSavedMarks } from "@/lib/words/saved-forms";
import { AppShell } from "@/components/AppShell";
import { AppToaster } from "@/components/AppToaster";
import { SavedWordsProvider } from "@/components/SavedWordsProvider";
import { TimezoneSync } from "@/components/TimezoneSync";
import { WordCardHost } from "@/components/WordCardHost";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile();
  // No name yet means onboarding is not finished.
  if (!profile?.display_name) redirect("/onboarding");
  const savedMarks = await getSavedMarks(await createClient());

  return (
    <SavedWordsProvider initialForms={savedMarks.forms} initialEntryIds={savedMarks.entryIds}>
      <WordCardHost>
        <AppShell name={profile.display_name}>{children}</AppShell>
      </WordCardHost>
      <AppToaster />
      <TimezoneSync />
    </SavedWordsProvider>
  );
}
