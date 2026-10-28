"use client";

import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { CircleUser, Inbox, Laptop, LogOut, Moon, ShieldCheck, Sun } from "lucide-react";
import { logout } from "@/app/(app)/actions";
import { FeedbackDialog } from "@/components/FeedbackDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Laptop },
] as const;

/** One menu for the account: who is signed in, the colour theme, Send feedback and Log out. Keeps the top bar to one row on phones. */
export function AccountMenu({ name, isAdmin = false }: { name: string; isAdmin?: boolean }) {
  const { theme, setTheme } = useTheme();
  const [isLoggingOut, startLogout] = useTransition();
  const [isFeedbackOpen, setFeedbackOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // false on the server, true in the browser: avoids a theme hydration mismatch
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button ref={menuButton} variant="ghost" size="icon" aria-label={`Account menu for ${name}`}>
            <CircleUser aria-hidden className="!size-6" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="min-w-52"
          // While the feedback dialog opens, focus belongs to the dialog, not back on the menu button.
          onCloseAutoFocus={(event) => isFeedbackOpen && event.preventDefault()}
        >
          <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {mounted && (
            <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
              {THEMES.map(({ value, label, icon: Icon }) => (
                <DropdownMenuRadioItem key={value} value={value} className="min-h-11 gap-2">
                  <Icon aria-hidden size={16} className="text-muted-foreground" />
                  {label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          )}
          <DropdownMenuSeparator />
          {isAdmin && (
            <DropdownMenuItem asChild className="min-h-11">
              <Link href="/admin">
                <ShieldCheck aria-hidden /> Admin
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="min-h-11" onSelect={() => setFeedbackOpen(true)}>
            <Inbox aria-hidden /> Send feedback
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-11" disabled={isLoggingOut} onSelect={() => startLogout(() => logout())}>
            <LogOut aria-hidden /> Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {isFeedbackOpen && (
        <FeedbackDialog
          onClose={() => {
            setFeedbackOpen(false);
            // Back on the button that opened the menu, once the dialog has gone.
            setTimeout(() => menuButton.current?.focus(), 50);
          }}
        />
      )}
    </>
  );
}
