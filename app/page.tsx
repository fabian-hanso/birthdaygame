import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/get-profile";
import { createSupabaseClient } from "@/lib/supabase";
import { OnboardingForm } from "@/app/onboarding-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function Home() {
  const profile = await getCurrentProfile();
  if (profile) {
    redirect("/drinks");
  }

  const supabase = createSupabaseClient();
  const { data: existingProfiles } = await supabase.from("profiles").select("avatar");
  const takenAvatars = (existingProfiles ?? []).map((p) => p.avatar);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <p className="text-5xl">🍻</p>
          <CardTitle className="mt-2 text-2xl">Wer hat was getrunken?</CardTitle>
          <CardDescription>
            Gib deinen Namen ein und wähl dir ein Profilbild – dann geht&apos;s los.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OnboardingForm takenAvatars={takenAvatars} />
        </CardContent>
        <CardFooter className="justify-center">
          <Button
            render={<Link href="/ranking" />}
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
