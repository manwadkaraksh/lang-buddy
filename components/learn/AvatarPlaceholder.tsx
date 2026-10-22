import { cn } from "@/lib/utils";

/** Stand-in until the SVG avatars with moods are built: an initial in a round badge. The name is always printed beside it. */
export function AvatarPlaceholder({ name, size = 48, className }: { name: string; size?: number; className?: string }) {
  const initial = name.replace(/^(Frau|Herr)\s+/, "").charAt(0).toUpperCase();
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className={cn("inline-grid shrink-0 place-items-center rounded-full bg-secondary font-extrabold text-ink", className)}
    >
      {initial}
    </span>
  );
}
