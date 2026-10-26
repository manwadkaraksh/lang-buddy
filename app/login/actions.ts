"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isDemoAccountAvailable } from "@/lib/demo-account";
import { classifyCodeError, isCompleteCode, isValidEmail, normalizeCode, type SignInErrorKind } from "@/lib/auth/errors";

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

export type CodeState = { error: SignInErrorKind } | undefined;

/**
 * Checks the code from the sign-in email, sets the session cookie and sends the learner into the app (PRD 8.1). Nothing about the
 * email or the code is logged. A wrong and an expired code look the same to Supabase, and Supabase limits how many tries it allows.
 */
export async function verifyCode(email: string, code: string): Promise<CodeState> {
  const token = normalizeCode(code);
  if (!isValidEmail(email)) return { error: "invalid_email" };
  if (!isCompleteCode(token)) return { error: "invalid_code" };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: "email" });
  if (error) return { error: classifyCodeError(error) };

  redirect("/today");
}
