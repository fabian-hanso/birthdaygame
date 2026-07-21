"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  createSupabaseClient,
  type DrinkBreakdownEntry,
  type LeaderboardEntry,
} from "@/lib/supabase";

function BreakdownList({ profileId }: { profileId: string }) {
  const [breakdown, setBreakdown] = useState<DrinkBreakdownEntry[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    const supabase = createSupabaseClient();

    supabase
      .from("drink_breakdown")
      .select("*")
      .eq("profile_id", profileId)
      .order("drink_count", { ascending: false })
      .then(({ data }) => {
        if (!cancelled) setBreakdown((data as DrinkBreakdownEntry[] | null) ?? []);
      });

    return () => {
      cancelled = true;
    };
  }, [profileId]);

  if (breakdown === null) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (breakdown.length === 0) {
    return <p className="text-sm text-muted-foreground">Noch nichts getrunken. Sehr schwach!</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {breakdown.map((item) => (
        <li
          key={item.drink_id}
          className="flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-sm"
        >
          <span>
            {item.drink_emoji} {item.drink_name}
          </span>
          <span className="font-bold tabular-nums">{item.drink_count}×</span>
        </li>
      ))}
    </ul>
  );
}

export function ProfileBreakdownDialog({
  entry,
  onOpenChange,
}: {
  entry: LeaderboardEntry | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={entry !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        {entry && (
          <>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <Avatar size="lg">
                  <AvatarFallback className="text-lg">{entry.avatar}</AvatarFallback>
                </Avatar>
                <div>
                  <DialogTitle>{entry.username}</DialogTitle>
                  <DialogDescription>
                    {entry.drink_count} Getränke insgesamt
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <BreakdownList key={entry.id} profileId={entry.id} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
