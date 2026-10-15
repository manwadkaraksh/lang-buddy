import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/profile/queries";
import { OnboardingForm } from "@/components/onboarding-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Welcome · Lang Buddy" };

export default async function OnboardingPage() {
  const { profile } = await requireProfile();
  if (profile?.display_name) redirect("/today");

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">Welcome!</CardTitle>
          <CardDescription>Two quick questions, then you can start.</CardDescription>
        </CardHeader>
        <CardContent>
          <OnboardingForm />
        </CardContent>
      </Card>
    </main>
  );
}
