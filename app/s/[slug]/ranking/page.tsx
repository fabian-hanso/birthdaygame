import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseClient, type Drink, type LeaderboardEntry } from "@/lib/supabase";
import { getCurrentProfile, getSessionBySlug } from "@/lib/get-session";
import { Leaderboard } from "@/app/s/[slug]/ranking/leaderboard";
import { Button } from "@/components/ui/button";

export default async function RankingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const session = await getSessionBySlug(slug);
  if (!session) {
    notFound();
  }

  const supabase = createSupabaseClient();
  const [profile, { data: entries }, { data: drinks }] = await Promise.all([
    getCurrentProfile(slug, session.id),
    supabase
      .from("leaderboard")
      .select("*")
      .eq("session_id", session.id) as unknown as Promise<{
      data: LeaderboardEntry[] | null;
    }>,
    supabase
      .from("drinks")
      .select("*")
      .eq("session_id", session.id) as unknown as Promise<{
      data: Drink[] | null;
    }>,
  ]);

  return (
    <div className="flex flex-1 flex-col px-6 py-10">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">🏆 {session.name}</h1>
          {profile && (
            <Button
              render={<Link href={`/s/${slug}/drinks`} />}
              variant="outline"
              className="h-11 touch-manipulation px-4"
            >
              🍹 Getränke
            </Button>
          )}
        </div>

        <Leaderboard
          sessionId={session.id}
          initialEntries={entries ?? []}
          drinks={drinks ?? []}
        />
      </div>
    </div>
  );
}
