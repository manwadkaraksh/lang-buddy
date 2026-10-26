import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

function isAuthorised(header: string | null) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Daily ping from Vercel Cron (vercel.json). One tiny read keeps the free Supabase project from pausing after a week without
 * visitors. It returns nothing about the data and logs nothing but the outcome.
 */
export async function GET(request: Request) {
  if (!isAuthorised(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { error } = await createAdminClient().from("profiles").select("id", { count: "exact", head: true });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    logger.error("keep-awake ping failed", { type: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
