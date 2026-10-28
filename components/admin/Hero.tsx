export type HeroTile = { value: string; label: string; note?: string };

/** The deep teal summary at the top of the Overview: one sentence about the period, a ring for the main share and a tile or two. */
export function Hero({
  eyebrow,
  title,
  subtitle,
  percent,
  ringLabel,
  tiles,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  percent: number;
  ringLabel: string;
  tiles: HeroTile[];
}) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const shown = Math.max(0, Math.min(100, percent));
  return (
    <section
      aria-label="Summary"
      className="flex flex-col gap-6 rounded-[24px] bg-gradient-to-r from-[var(--a-hero-from)] to-[var(--a-hero-to)] p-6 text-white shadow-[var(--a-shadow)] md:flex-row md:items-center md:justify-between md:p-8"
    >
      <div className="min-w-0 space-y-2">
        <p className="text-label uppercase text-white/80">{eyebrow}</p>
        <h2 className="text-[1.6rem] font-extrabold leading-tight tracking-tight">{title}</h2>
        <p className="text-white/90">{subtitle}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="flex min-h-20 items-center gap-4 rounded-2xl bg-[var(--a-hero-tile)] px-5 py-3">
          <svg viewBox="0 0 64 64" className="size-14 shrink-0 -rotate-90" aria-hidden>
            <circle cx="32" cy="32" r={radius} fill="none" stroke="rgb(255 255 255 / 0.2)" strokeWidth="7" />
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="#7fe0d6"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${(shown / 100) * circumference} ${circumference}`}
            />
          </svg>
          <div>
            <p className="text-2xl font-extrabold leading-none">{shown}%</p>
            <p className="mt-1 text-sm text-white/85">{ringLabel}</p>
          </div>
        </div>
        {tiles.map((tile) => (
          <div key={tile.label} className="flex min-h-20 min-w-36 flex-col justify-center rounded-2xl bg-[var(--a-hero-tile)] px-5 py-3">
            <p className="text-3xl font-extrabold leading-none">{tile.value}</p>
            <p className="mt-1 text-sm text-white/85">{tile.label}</p>
            {tile.note && <p className="mt-1 text-xs font-bold text-white/80">{tile.note}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
