import { AdminFrame } from "@/components/admin/AdminFrame";
import { loadFeedbackCounts } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/admin/require-admin";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };

// Admin pages show live numbers and must never be cached or shared between visitors.
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // First: everything below reads data with the secret key, so a visitor who is not an admin must stop here.
  await requireAdmin();
  const counts = await loadFeedbackCounts().catch(() => null);

  return <AdminFrame newFeedback={counts?.new ?? 0}>{children}</AdminFrame>;
}
