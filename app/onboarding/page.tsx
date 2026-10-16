import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/profile/queries";
import { OnboardingForm } from "@/components/onboarding-form";
import { Wordmark } from "@/components/wordmark";

export const metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const { profile } = await requireProfile();
  if (profile?.display_name) redirect("/today");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-8 px-6 py-6">
      <Wordmark href="/onboarding" />
      <OnboardingForm />
    </main>
  );
}
