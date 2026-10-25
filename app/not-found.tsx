import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Shown for an address that does not exist, signed in or not. */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center gap-6 px-4 py-8">
      <div className="space-y-3 rounded-lg border border-line bg-surface p-6">
        <h1 className="font-german text-title-lg">We couldn&apos;t find that page</h1>
        <p className="text-ink-2">The address may be mistyped, or the page may have moved.</p>
        <div className="pt-2">
          <Button asChild>
            <Link href="/today">Go to Today</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
