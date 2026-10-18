import { PageContainer } from "@/components/PageContainer";
import { DictionaryView } from "@/components/DictionaryView";

export const metadata = { title: "Dictionary" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
  return (
    <PageContainer>
      <DictionaryView query={query} />
    </PageContainer>
  );
}
