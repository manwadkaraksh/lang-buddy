import { notFound } from "next/navigation";
import { AdminFrame } from "@/components/admin/AdminFrame";

export const metadata = { title: "Dev: admin preview", robots: { index: false, follow: false } };

/** The admin pages with sample data, for checking the design in a browser. Not available in production. */
export default function DevAdminLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <AdminFrame newFeedback={3} preview="/dev/admin">
      {children}
    </AdminFrame>
  );
}
