"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { updateFeedbackStatus } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/require-admin";

const inputSchema = z.object({ id: z.string().uuid(), status: z.enum(["new", "seen", "done"]) });

/** Changes the status of one piece of feedback. Checks the admin flag itself: a server action can be called by anyone who knows its name. */
export async function setFeedbackStatus(input: unknown): Promise<{ ok: boolean }> {
  await requireAdmin();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const ok = await updateFeedbackStatus(parsed.data.id, parsed.data.status);
  if (ok) revalidatePath("/admin/feedback");
  return { ok };
}
