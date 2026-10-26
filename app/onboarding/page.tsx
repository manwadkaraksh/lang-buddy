import { redirect } from "next/navigation";
import { getAllLessonIds, getLesson } from "@/lib/content/load";
import { FIRST_LESSON_ID } from "@/lib/onboarding/first-week";
import { buildPaceInput } from "@/lib/onboarding/pace";
import { requireProfile } from "@/lib/profile/queries";
import { OnboardingForm } from "@/components/onboarding-form";
import { Wordmark } from "@/components/wordmark";

export const metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const { profile } = await requireProfile();
  if (profile?.display_name) redirect("/today");
  const lesson = getLesson(FIRST_LESSON_ID);
  // The daily-goal step shows how long the course takes at each pace, from the real lesson minutes.
  const pace = buildPaceInput(
    getAllLessonIds().flatMap((id) => {
      const entry = getLesson(id);
      return entry ? [{ id, minutes: entry.minutes }] : [];
    }),
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <Wordmark href="/onboarding" />
      {/* The steps sit in the middle of the space under the logo, so a big screen is not left with an empty bottom half. */}
      <div className="my-auto">
        <OnboardingForm firstLesson={lesson ? { id: lesson.id, number: lesson.number, title: lesson.title, minutes: lesson.minutes } : null} pace={pace} />
      </div>
    </main>
  );
}
