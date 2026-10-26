import { createClient } from "@/lib/supabase/server";
import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";

/**
 * Landing point of the magic link. Turns the one-time token in the URL into
 * a session cookie, then sends the learner into the app.
 * Supports both link styles Supabase can send:
 *  - ?code=...                 (default PKCE template, same browser as sign-in)
 *  - ?token_hash=...&type=...  (custom template, works across devices)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  // Only allow same-site relative redirects.
  const nextParam = searchParams.get("next") ?? "/today";
  // Browsers read "/\" like "//", so reject backslashes too.
  const next =
    nextParam.startsWith("/") && !nextParam.startsWith("//") && !nextParam.includes("\\")
      ? nextParam
      : "/today";

  // Google (or the provider) sent the learner back without a code, for example after they pressed Cancel on its page.
  if (!code && !token_hash && (searchParams.get("error") || searchParams.get("error_description"))) {
    redirect("/login?error=oauth_failed");
  }

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect(next);
    redirect("/login?error=link_expired");
  }

  if (token_hash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash });
    if (!error) redirect(next);
    redirect("/login?error=link_expired");
  }

  redirect("/login?error=link_expired");
}
