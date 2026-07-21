"use client";

import { useFormStatus } from "react-dom";
import { deleteDrink } from "@/app/actions";
import type { Drink } from "@/lib/supabase";
import { Button } from "@/components/ui/button";

function DeleteButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="ghost"
      size="icon-sm"
      disabled={pending}
      className="touch-manipulation text-muted-foreground hover:text-destructive"
      aria-label="Getränk löschen"
    >
      ✕
    </Button>
  );
}

export function DrinkList({ slug, drinks }: { slug: string; drinks: Drink[] }) {
  if (drinks.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Noch keine Getränke – füg unten das erste hinzu.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-1">
      {drinks.map((drink) => (
        <li
          key={drink.id}
          className="flex items-center justify-between rounded-xl bg-muted px-3 py-2 text-sm"
        >
          <span>
            {drink.emoji} {drink.name}
          </span>
          <form action={deleteDrink.bind(null, slug, drink.id)}>
            <DeleteButton />
          </form>
        </li>
      ))}
    </ul>
  );
}
