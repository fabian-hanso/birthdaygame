"use client";

import { useFormStatus } from "react-dom";
import { logDrink, undoLastDrink } from "@/app/actions";
import type { Drink } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type RecentLog = {
  id: string;
  created_at: string;
  name: string;
  emoji: string;
};

function DrinkButton({ drink }: { drink: Drink }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="outline"
      disabled={pending}
      className="h-auto w-full touch-manipulation flex-col gap-2 rounded-2xl py-5 active:scale-95"
    >
      <span className="text-3xl">{drink.emoji}</span>
      <span className="text-sm font-medium">{drink.name}</span>
    </Button>
  );
}

function UndoButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="link"
      disabled={pending}
      className="h-11 touch-manipulation text-muted-foreground"
    >
      {pending ? "…" : "↩ Letztes Getränk rückgängig machen"}
    </Button>
  );
}

function timeAgo(iso: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "gerade eben";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `vor ${minutes} Min`;
  const hours = Math.floor(minutes / 60);
  return `vor ${hours} Std`;
}

export function DrinkGrid({
  slug,
  drinks,
  totalCount,
  recentLogs,
}: {
  slug: string;
  drinks: Drink[];
  totalCount: number;
  recentLogs: RecentLog[];
}) {
  return (
    <div className="flex flex-col gap-6">
      <Card size="sm">
        <CardContent className="text-center">
          <p className="text-sm text-muted-foreground">Getrunken bisher</p>
          <p className="text-3xl font-bold">{totalCount}</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-3 gap-3">
        {drinks.map((drink) => (
          <form key={drink.id} action={logDrink.bind(null, slug, drink.id)}>
            <DrinkButton drink={drink} />
          </form>
        ))}
      </div>

      {totalCount > 0 && (
        <form action={undoLastDrink.bind(null, slug)} className="text-center">
          <UndoButton />
        </form>
      )}

      {recentLogs.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-muted-foreground">Zuletzt</p>
          <ul className="flex flex-col gap-1">
            {recentLogs.map((log) => (
              <li
                key={log.id}
                className="flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-sm"
              >
                <span>
                  {log.emoji} {log.name}
                </span>
                <span className="text-muted-foreground">{timeAgo(log.created_at)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
