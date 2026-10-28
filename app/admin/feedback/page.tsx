import { FeedbackView } from "@/components/admin/FeedbackView";
import { loadFeedback, loadFeedbackCounts, type FeedbackStatus } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/require-admin";

const STATUSES = ["new", "seen", "done", "all"] as const;

export default async function AdminFeedbackPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const status: FeedbackStatus | "all" = STATUSES.find((value) => value === params.status) ?? "new";
  const [items, counts, newest] = await Promise.all([loadFeedback(status), loadFeedbackCounts(), loadFeedback("new")]);

  return <FeedbackView items={items} counts={counts} status={status} now={new Date()} recent={newest} />;
}
