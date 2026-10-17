"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Deletes the signed-in learner's whole tutor chat history. */
export async function clearChatHistory() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const };

  const { error } = await supabase.from("chat_messages").delete().eq("user_id", user.id);
  if (error) return { ok: false as const };

  revalidatePath("/ask");
  return { ok: true as const };
}
