import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { requireProfile } from "@/lib/profile/queries";
import { AppNav } from "@/components/app-nav";
import { LogoutButton } from "@/components/logout-button";
import { ThemeSwitcher } from "@/components/theme-switcher";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile();
  // No name yet means onboarding is not finished.
  if (!profile?.display_name) redirect("/onboarding");

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center gap-3 border-b px-4">
        <Link href="/today" className="font-semibold">
          Lang Buddy
        </Link>
        {/* Placeholder: becomes the dictionary search in Milestone 2 */}
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            disabled
            aria-label="Dictionary search (coming soon)"
            className="rounded-md p-2 text-muted-foreground disabled:opacity-60"
          >
            <Search size={18} aria-hidden />
          </button>
          <span className="hidden text-sm text-muted-foreground sm:inline">{profile.display_name}</span>
          <ThemeSwitcher />
          <LogoutButton />
        </div>
      </header>
      <div className="flex flex-1">
        <AppNav />
        <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8">{children}</main>
      </div>
    </div>
  );
}
