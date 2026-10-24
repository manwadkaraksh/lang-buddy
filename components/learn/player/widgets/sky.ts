// The maths behind the clock step: which sky, which word for the time of day, and where the sun or moon sits on its arc.

export type SkyPhase = "dawn" | "day" | "dusk" | "night";

/** The sky behind the sun or moon. Fixed hours, because the lesson teaches clock times, not sunrise tables. */
export function skyPhase(hour: number): SkyPhase {
  if (hour < 8) return "dawn";
  if (hour < 17) return "day";
  if (hour < 20) return "dusk";
  return "night";
}

/** The English word shown beside the time: Morning, Afternoon, Evening or Night. */
export function periodWord(hour: number): string {
  if (hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";
  if (hour < 21) return "Evening";
  return "Night";
}

/** After 20:00 the sun has gone and the moon is out (the same hour the lesson says Gute Nacht is only for bed). */
export function isNight(hour: number): boolean {
  return hour >= 20;
}

/** "5" becomes "05:00", 8.25 becomes "08:15". */
export function formatClock(hour: number): string {
  const whole = Math.floor(hour);
  const minutes = Math.round((hour - whole) * 60);
  const carry = minutes === 60 ? 1 : 0;
  return `${String(whole + carry).padStart(2, "0")}:${String(minutes === 60 ? 0 : minutes).padStart(2, "0")}`;
}

export type ArcGeometry = { cx: number; cy: number; radius: number };

/** The half circle the sun travels: left end at the slider's start, right end at its finish, the top at noon of the range. */
export const ARC: ArcGeometry = { cx: 100, cy: 100, radius: 76 };

/** Where the sun or moon is on the arc for an hour, in the arc's own drawing units (a 200 by 110 box). */
export function arcPoint(hour: number, from: number, to: number, arc: ArcGeometry = ARC): { x: number; y: number } {
  const span = to - from;
  const progress = span <= 0 ? 0 : Math.min(1, Math.max(0, (hour - from) / span));
  const angle = Math.PI * (1 - progress);
  return { x: arc.cx + arc.radius * Math.cos(angle), y: arc.cy - arc.radius * Math.sin(angle) };
}

/** The preset times: the lesson's own, or one in the middle of each band when it gives none. */
export function presetsFor(
  bands: { until: number; de: string }[],
  from: number,
  presets: { hour: number; label: string }[] | undefined,
): { hour: number; label: string }[] {
  if (presets && presets.length > 0) return presets;
  return bands.map((band, index) => {
    const start = index === 0 ? from : bands[index - 1].until;
    return { hour: Math.round((start + band.until) / 2), label: band.de };
  });
}
