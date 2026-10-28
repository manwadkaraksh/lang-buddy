import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Returns the signed-in learner's id and profile, or redirects to the login page. It reads the id from the signed token with
 * getClaims(), which checks the token's signature in the server without a network call, instead of asking Supabase Auth on every page
 * (getUser() is a round trip). Pages that only show data can rely on this; anything that changes data (server actions, API routes)
 * still calls getUser(), which also notices a session that was ended elsewhere.
 *
 * Wrapped in cache(), so the layout and the page of one request share a single lookup instead of each making their own.
 */
export const requireProfile = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, daily_goal_minutes, level, created_at, is_admin")
    .eq("id", id)
    .maybeSingle();

  // created_at is the account's age, used by the first-week card; the profile row is made when the account is.
  return { user: { id, created_at: profile?.created_at as string | undefined }, profile };
});
