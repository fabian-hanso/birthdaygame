"use client";

import { useEffect, useState } from "react";
import { createSupabaseClient, type LeaderboardEntry } from "@/lib/supabase";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ProfileBreakdownDialog } from "@/app/ranking/profile-breakdown-dialog";

const MEDALS = ["🥇", "🥈", "🥉"];

export function Leaderboard({
  initialEntries,
}: {
  initialEntries: LeaderboardEntry[];
}) {
  const [entries, setEntries] = useState(initialEntries);
  const [selected, setSelected] = useState<LeaderboardEntry | null>(null);

  useEffect(() => {
    const supabase = createSupabaseClient();

    async function refresh() {
      const { data } = await supabase.from("leaderboard").select("*");
      if (data) setEntries(data as LeaderboardEntry[]);
    }

    const channel = supabase
      .channel("drink_logs_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "drink_logs" },
        () => {
          refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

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
