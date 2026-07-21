"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { createSupabaseClient, type Drink, type LeaderboardEntry } from "@/lib/supabase";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ProfileBreakdownDialog } from "@/app/s/[slug]/ranking/profile-breakdown-dialog";

const MEDALS = ["🥇", "🥈", "🥉"];

export function Leaderboard({
  sessionId,
  initialEntries,
  drinks,
}: {
  sessionId: string;
  initialEntries: LeaderboardEntry[];
  drinks: Drink[];
}) {
  const [entries, setEntries] = useState(initialEntries);
  const [selected, setSelected] = useState<LeaderboardEntry | null>(null);

  // Refs mirroring the latest state/props so the realtime callback below
  // (subscribed once on mount) never reads stale closures.
  const entriesRef = useRef(entries);
  const drinksRef = useRef(drinks);
  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);
  useEffect(() => {
    drinksRef.current = drinks;
  }, [drinks]);

  useEffect(() => {
    const supabase = createSupabaseClient();

    async function refresh() {
      const { data } = await supabase
        .from("leaderboard")
        .select("*")
        .eq("session_id", sessionId);
      if (data) setEntries(data as LeaderboardEntry[]);
    }

    const channel = supabase
      .channel(`drink_logs_changes_${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "drink_logs",
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const profileId = payload.new.profile_id as string;
          const drinkId = payload.new.drink_id as string;
          const profile = entriesRef.current.find((e) => e.id === profileId);
          const drink = drinksRef.current.find((d) => d.id === drinkId);
          if (profile && drink) {
            toast(
              `${profile.avatar} ${profile.username} hat ${drink.emoji} ${drink.name} getrunken!`
            );
          }
          refresh();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "drink_logs",
          filter: `session_id=eq.${sessionId}`,
        },
        () => {
          refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  if (entries.length === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        Noch niemand hat getrunken. Sei der Erste! 🍻
      </p>
    );
  }

  return (
    <>
      <ul className="flex flex-col gap-2">
        {entries.map((entry, index) => (
          <li key={entry.id}>
            <Card size="sm" className="py-0">
              <button
                type="button"
                onClick={() => setSelected(entry)}
                className="flex w-full touch-manipulation items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors hover:bg-muted active:bg-muted"
              >
                <span className="w-7 text-center text-lg">
                  {MEDALS[index] ?? (
                    <Badge variant="secondary">{index + 1}</Badge>
                  )}
                </span>
                <Avatar>
                  <AvatarFallback className="text-lg">{entry.avatar}</AvatarFallback>
                </Avatar>
                <span className="flex-1 truncate font-medium">{entry.username}</span>
                <span className="text-lg font-bold tabular-nums">{entry.drink_count}</span>
              </button>
            </Card>
          </li>
        ))}
      </ul>

      <ProfileBreakdownDialog
        entry={selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </>
  );
}
