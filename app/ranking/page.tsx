import Link from "next/link";
import { createSupabaseClient, type LeaderboardEntry } from "@/lib/supabase";
import { getCurrentProfile } from "@/lib/get-profile";
import { Leaderboard } from "@/app/ranking/leaderboard";
import { Button } from "@/components/ui/button";

export default async function RankingPage() {
  const [profile, { data: entries }] = await Promise.all([
    getCurrentProfile(),
    createSupabaseClient()
      .from("leaderboard")
      .select("*") as unknown as Promise<{ data: LeaderboardEntry[] | null }>,
  ]);

  return (
    <div className="flex flex-1 flex-col px-6 py-10">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">🏆 Ranking</h1>
          {profile && (
            <Button
              render={<Link href="/drinks" />}
              variant="outline"
              className="h-11 touch-manipulation px-4"
            >
              🍹 Getränke
            </Button>
          )}
        </div>

        <Leaderboard initialEntries={entries ?? []} />
      </div>
    </div>
  );
}
