import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * The signed-in account's id when it is an admin, otherwise null. The flag is read with the learner's own session (the "read own"
 * policy), and getUser() asks Supabase Auth, so a session that was ended elsewhere is not trusted. Cached per request.
 */
export const getAdminId = cache(async (): Promise<string | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
  return data?.is_admin === true ? user.id : null;
});

/**
 * Guards an admin page or action. Anyone who is not an admin (signed in or not) gets the ordinary "not found" page, so the page's
 * existence is not revealed. Call it first in every admin page, layout and server action: the admin data is read with the secret
 * key, which skips Row Level Security, so this check is the only thing between a visitor and that data.
 */
export async function requireAdmin(): Promise<string> {
  const id = await getAdminId();
  if (!id) notFound();
  return id;
}
