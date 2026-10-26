/**
 * "Continue with Google" is shown only when GOOGLE_SIGN_IN=true (a server-side switch, like the demo link), so the button can be shipped
 * before Google and Supabase are set up and switched on afterwards without a code change (PRD 8.1).
 */
export function isGoogleSignInOn(env: Record<string, string | undefined> = process.env): boolean {
  return env.GOOGLE_SIGN_IN === "true";
}
