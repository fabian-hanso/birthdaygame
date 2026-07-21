import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentProfile, getSessionBySlug } from "@/lib/get-session";
import { createSupabaseClient } from "@/lib/supabase";
import { OnboardingForm } from "@/app/s/[slug]/onboarding-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function JoinPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const session = await getSessionBySlug(slug);
  if (!session) {
    notFound();
  }

  const profile = await getCurrentProfile(slug, session.id);
  if (profile) {
    redirect(`/s/${slug}/drinks`);
  }

  const supabase = createSupabaseClient();
  const { data: existingProfiles } = await supabase
    .from("profiles")
    .select("avatar")
    .eq("session_id", session.id);
  const takenAvatars = (existingProfiles ?? []).map((p) => p.avatar);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <p className="text-5xl">🍻</p>
          <CardTitle className="mt-2 text-2xl">{session.name}</CardTitle>
          <CardDescription>
            Gib deinen Namen ein und wähl dir ein Profilbild – dann geht&apos;s los.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OnboardingForm slug={slug} takenAvatars={takenAvatars} />
        </CardContent>
        <CardFooter className="justify-center">
          <Button
            render={<Link href={`/s/${slug}/ranking`} />}
            variant="link"
            className="h-11 touch-manipulation"
          >
            Nur zuschauen? Zum Ranking 🏆
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
