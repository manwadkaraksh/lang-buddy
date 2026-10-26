"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isDemoAccountAvailable } from "@/lib/demo-account";

export type DemoState = { error?: string } | undefined;

/**
 * Signs straight into the demo learner, in local development only (PRD 8.1). The credentials
 * live only in server environment variables; the browser never sees them.
 */
export async function signInDemo(): Promise<DemoState> {
  if (!isDemoAccountAvailable()) return { error: "The demo account isn't available. Sign in with your email instead." };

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
