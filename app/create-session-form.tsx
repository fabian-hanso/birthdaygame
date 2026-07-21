"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createSession } from "@/app/actions";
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
      {pending ? "Wird erstellt…" : "Party erstellen 🎉"}
    </Button>
  );
}

export function CreateSessionForm() {
  const [state, formAction] = useActionState(createSession, {});

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Name der Party</Label>
        <Input
          id="name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={40}
          placeholder="z.B. Fabis Geburtstag"
        />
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
