import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Returns the signed-in user and their profile, or redirects.
 * getUser() asks Supabase to validate the token, so it can be trusted
 * on the server (unlike reading the cookie directly).
 */
export async function requireProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, daily_goal_minutes, level")
    .eq("id", user.id)
    .maybeSingle();

  return { user, profile };
}
