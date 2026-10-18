import { PageContainer } from "@/components/PageContainer";
import { requireProfile } from "@/lib/profile/queries";

export const metadata = { title: "Today" };

export default async function TodayPage() {
  const { profile } = await requireProfile();

  return (
    <PageContainer>
      <section className="space-y-2">
        <h1 className="font-german text-title-lg">
          <span lang="de">Hallo</span>, {profile?.display_name}!
        </h1>
        <p className="text-muted-foreground">
          Your goal is {profile?.daily_goal_minutes} minutes a day. Your next lesson, words to
          review and streak will show up here in later milestones.
        </p>
      </section>
    </PageContainer>
  );
}
