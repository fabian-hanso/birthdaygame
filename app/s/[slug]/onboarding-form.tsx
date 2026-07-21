"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createProfile } from "@/app/actions";
import { AVATAR_EMOJIS } from "@/lib/profile-cookie";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-12 w-full touch-manipulation text-base"
    >
      {pending ? "Wird angelegt…" : "Los geht's!"}
    </Button>
  );
}

export function OnboardingForm({
  slug,
  takenAvatars,
}: {
  slug: string;
  takenAvatars: string[];
}) {
  const [state, formAction] = useActionState(createProfile.bind(null, slug), {});
  const taken = new Set(takenAvatars);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="username">Dein Vorname</Label>
        <Input
          id="username"
          name="username"
          type="text"
          required
          minLength={2}
          maxLength={20}
          placeholder="z.B. Kevin, Walter, ..."
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label>Profilbild</Label>
        <div className="grid grid-cols-4 gap-3">
          {AVATAR_EMOJIS.map((emoji) => {
            const isTaken = taken.has(emoji);
            return (
              <label key={emoji} className="block">
                <input
                  type="radio"
                  name="avatar"
                  value={emoji}
                  required
                  disabled={isTaken}
                  className="peer sr-only"
                />
                <span className="flex aspect-square w-full touch-manipulation cursor-pointer items-center justify-center rounded-xl border border-border text-2xl transition-colors peer-hover:bg-muted peer-checked:border-primary peer-checked:bg-primary/10 peer-disabled:cursor-not-allowed peer-disabled:opacity-60">
                  {emoji}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      <SubmitButton />
    </form>
  );
}
