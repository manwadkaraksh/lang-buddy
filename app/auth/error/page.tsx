import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">That link didn&apos;t work</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>{error ?? "Something went wrong."} Sign-in links expire and work once.</p>
          <Link href="/login" className="underline underline-offset-4">
            Request a new link
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
