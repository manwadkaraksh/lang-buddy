import Link from "next/link";

export const metadata = { title: "Terms" };

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="font-german text-3xl font-semibold">Terms</h1>
      <p className="text-ink-2">Placeholder: the full text must be written before real users arrive.</p>
      <Link href="/login" className="text-senf-ink underline underline-offset-4">
        Back to sign in
      </Link>
    </main>
  );
}
