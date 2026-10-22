import { Volume2 } from "lucide-react";

/** Audio arrives with pre-generated clips (Milestone 5). Until then it stays visible but disabled, like Listen elsewhere. */
export function SpeakButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      disabled
      aria-label={`Listen to ${label} (audio is coming soon)`}
      className="grid size-11 shrink-0 place-items-center rounded-full text-ink-2 opacity-50"
    >
      <Volume2 size={18} aria-hidden />
    </button>
  );
}
