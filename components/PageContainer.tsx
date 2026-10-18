import { cn } from "@/lib/utils";

/**
 * The width and padding every signed-in page shares: a centered reading column (about 48rem),
 * so lines stay readable and big screens are not left lopsided. It grows to fill the scrolling
 * area, which lets a page such as Ask pin its composer to the bottom.
 */
export function PageContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-3xl flex-1 px-4 py-4 md:px-8 md:py-8", className)}>{children}</div>;
}
