import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "@/components/login-form";
import { Wordmark } from "@/components/wordmark";
import { pickSceneLine } from "@/lib/auth/scene-lines";
import { isDemoAccountAvailable } from "@/lib/demo-account";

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

  const scene = (
    <figure>
      <blockquote lang="de" className="font-german text-2xl leading-snug md:text-4xl">{line.german}</blockquote>
      <p className="mt-1 opacity-70 md:mt-2 md:text-lg">{line.english}</p>
      <figcaption className="mt-2 text-label uppercase opacity-70">{line.speaker}</figcaption>
    </figure>
  );

  return (
    <div className="grid min-h-dvh grid-cols-1 md:grid-cols-2">
      {/* Phones: wordmark and scene line above the form */}
      <header className="space-y-4 px-6 pt-6 md:hidden">
        <Wordmark />
        {scene}
      </header>

      {/* Desktop: dark left panel */}
      <aside className="hidden flex-col justify-between bg-ink p-12 text-background md:flex">
        <Wordmark className="text-background" />
        {scene}
        <p className="max-w-sm opacity-70">
          Learn German from A1 with a calm course, an AI tutor and your own vocabulary.
        </p>
      </aside>

      <main className="flex items-start justify-center px-6 py-8 md:items-center md:p-12">
        <div className="w-full max-w-sm">
          <LoginForm linkProblem={error === "link_expired" ? "expired" : undefined} showDemo={isDemoAccountAvailable()} />
        </div>
      </main>
    </div>
  );
}
