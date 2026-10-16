import Link from "next/link";
import { cn } from "@/lib/utils";

export function Wordmark({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2 font-german text-xl font-semibold", className)}
    >
      <span aria-hidden className="inline-block size-7 rounded-md bg-senf" />
      Lang Buddy
    </Link>
  );
}
