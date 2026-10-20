import { cookies } from "next/headers";
import { TIMEZONE_COOKIE } from "@/lib/time/timezone-cookie";

const FALLBACK_TIMEZONE = "UTC";

export function isValidTimeZone(value: string | undefined): value is string {
  if (!value) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/**
 * The learner's time zone, so a day starts at midnight where they are. UTC until the browser has told us
 * (the first visit), and UTC again if the cookie holds anything that is not a time zone.
 */
export async function getTimeZone(): Promise<string> {
  const value = (await cookies()).get(TIMEZONE_COOKIE)?.value;
  return isValidTimeZone(value) ? value : FALLBACK_TIMEZONE;
}
