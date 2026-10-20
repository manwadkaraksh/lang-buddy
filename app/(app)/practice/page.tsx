import { QuizView } from "@/components/QuizView";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Practice" };

export default async function Page() {
  const supabase = await createClient();
  // RLS limits both counts to the signed-in learner. A word is due when its FSRS card says so.
  const [{ count: wordCount }, { count: dueCount }] = await Promise.all([
    supabase.from("words").select("id", { count: "exact", head: true }),
    supabase.from("reviews").select("word_id", { count: "exact", head: true }).lte("due", new Date().toISOString()),
  ]);

  return <QuizView wordCount={wordCount ?? 0} dueCount={dueCount ?? 0} />;
}
