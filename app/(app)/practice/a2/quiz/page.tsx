import { A1QuizView } from "@/components/A1QuizView";
import { createClient } from "@/lib/supabase/server";
import { THEME_LABELS, TYPE_LABELS, type A1Theme, type A1Type } from "@/lib/vocabulary/browse";
import { getA1Sources } from "@/lib/vocabulary/list";
import { countKnownA1 } from "@/lib/vocabulary/progress";

export const metadata = { title: "A2 vocabulary quiz" };

/** Practice → A2 vocabulary quiz. Open to every learner, whatever their lesson or Collection. */
export default async function Page() {
  const supabase = await createClient();
  const sources = getA1Sources("a2");
  const typeCounts = Object.fromEntries((Object.keys(TYPE_LABELS) as A1Type[]).map((type) => [type, sources.filter((s) => s.type === type).length])) as Record<A1Type, number>;
  const themeCounts = Object.fromEntries((Object.keys(THEME_LABELS) as A1Theme[]).map((theme) => [theme, sources.filter((s) => s.item.theme === theme).length])) as Record<A1Theme, number>;
  return <A1QuizView level="a2" total={sources.length} known={await countKnownA1(supabase, "a2")} typeCounts={typeCounts} themeCounts={themeCounts} />;
}
