import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** The small "← Today" or "← Practice" link above the title of a page that is opened from another page. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="-ml-2 inline-flex min-h-11 items-center gap-2 self-start rounded-md px-2 text-sm font-semibold text-brand-ink hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
    >
      <ArrowLeft size={16} aria-hidden /> {children}
    </Link>
  );
}
