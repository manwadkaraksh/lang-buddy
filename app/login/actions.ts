"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type DemoState = { error?: string } | undefined;

/**
 * Signs straight into the seeded demo learner (PRD section 12). The credentials
 * live only in server environment variables; the browser never sees them.
 */
export async function signInDemo(): Promise<DemoState> {
  const email = process.env.DEMO_USER_EMAIL;
  const password = process.env.DEMO_USER_PASSWORD;
  if (!email || !password) {
    return { error: "The demo account isn't set up yet. Sign in with your email instead." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "We couldn't open the demo account just now. Please try again." };

  redirect("/today");
}
