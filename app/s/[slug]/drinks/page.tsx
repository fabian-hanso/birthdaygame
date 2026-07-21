import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentProfile, getSessionBySlug } from "@/lib/get-session";
import { createSupabaseClient, type Drink } from "@/lib/supabase";
import { DrinkGrid } from "@/app/s/[slug]/drinks/drink-grid";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

type RecentLog = {
  id: string;
  created_at: string;
  drinks: { name: string; emoji: string } | null;
};

export default async function DrinksPage({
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
  if (!profile) {
    redirect(`/s/${slug}`);
  }

  const supabase = createSupabaseClient();

  const [{ data: drinks }, { data: recentLogs }, { count }] = await Promise.all([
    supabase
      .from("drinks")
      .select("*")
      .eq("session_id", session.id)
      .order("sort_order") as unknown as Promise<{ data: Drink[] | null }>,
    supabase
      .from("drink_logs")
      .select("id, created_at, drinks(name, emoji)")
      .eq("profile_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(5) as unknown as Promise<{ data: RecentLog[] | null }>,
    supabase
      .from("drink_logs")
      .select("*", { count: "exact", head: true })
      .eq("profile_id", profile.id),
  ]);

  return (
    <div className="flex flex-1 flex-col px-6 py-10">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar size="lg">
              <AvatarFallback className="text-lg">{profile.avatar}</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-xl font-bold">{profile.username}</h1>
            </div>
          </div>
          <Button
            render={<Link href={`/s/${slug}/ranking`} />}
            variant="outline"
            className="h-11 touch-manipulation px-4"
          >
            🏆 Ranking
          </Button>
        </div>

        <DrinkGrid
          slug={slug}
          drinks={drinks ?? []}
          totalCount={count ?? 0}
          recentLogs={(recentLogs ?? []).map((log) => ({
            id: log.id,
            created_at: log.created_at,
            name: log.drinks?.name ?? "Getränk",
            emoji: log.drinks?.emoji ?? "🥤",
          }))}
        />
      </div>
    </div>
  );
}
