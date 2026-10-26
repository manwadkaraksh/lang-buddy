import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "@/components/login-form";
import { WelcomeLine } from "@/components/auth/WelcomeLine";
import { Wordmark } from "@/components/wordmark";
import { pickSceneLine } from "@/lib/auth/scene-lines";
import { isDemoAccountAvailable } from "@/lib/demo-account";
import { isGoogleSignInOn } from "@/lib/auth/google";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/today");

  const { error } = await searchParams;
  const line = pickSceneLine(); // a different cast member on each visit

  return (
    // On a phone the form row takes the spare height, so the welcome card and the form sit together at the top.
    <div className="grid min-h-dvh grid-cols-1 grid-rows-[auto_1fr] md:grid-cols-2 md:grid-rows-1">
      {/* Phones: wordmark and scene line above the form */}
      <header className="space-y-4 px-6 pt-6 md:hidden">
        <Wordmark />
        <WelcomeLine line={line} variant="card" />
      </header>

      {/* Desktop: dark left panel */}
      <aside className="hidden flex-col justify-between bg-ink p-12 text-background md:flex">
        <Wordmark className="text-background" />
        <WelcomeLine line={line} variant="panel" />
        <p className="max-w-sm opacity-70">
          Learn German from A1 with a calm course, an AI tutor and your own vocabulary.
        </p>
      </aside>

      <main className="flex items-start justify-center px-6 py-8 md:items-center md:p-12">
        <div className="w-full max-w-sm">
          <LoginForm
            linkProblem={error === "link_expired" ? "expired" : error === "oauth_failed" ? "oauth_failed" : undefined}
            showDemo={isDemoAccountAvailable()}
            showGoogle={isGoogleSignInOn()}
          />
        </div>
      </main>
    </div>
  );
}
