import { PageContainer } from "@/components/PageContainer";

export const metadata = { title: "Lesson 1" };

export default function Page() {
  return (
    <PageContainer>
      <section className="space-y-2">
        <p className="text-label uppercase text-ink-2">Module 1 · Lesson 1</p>
        <h1 className="font-german text-title-lg">Hello, Moin, Servus</h1>
        <p className="text-ink-2">The lesson player arrives in Milestone 4. This is where you start.</p>
      </section>
    </PageContainer>
  );
}
