import { requireProfile } from "@/lib/profile/queries";

export const metadata = { title: "Today · Lang Buddy" };

export default async function TodayPage() {
  const { profile } = await requireProfile();

  return (
    <section className="max-w-2xl space-y-2">
      <h1 className="text-2xl font-semibold">Hallo, {profile?.display_name}!</h1>
      <p className="text-muted-foreground">
        Your goal is {profile?.daily_goal_minutes} minutes a day. Your next lesson, words to
        review and streak will show up here in later milestones.
      </p>
    </section>
  );
}
