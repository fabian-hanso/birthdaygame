"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { renameSession } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      variant="outline"
      className="h-11 touch-manipulation"
    >
      {pending ? "…" : "Speichern"}
    </Button>
  );
}

export function RenameSessionForm({
  slug,
  currentName,
}: {
  slug: string;
  currentName: string;
}) {
  const [state, formAction] = useActionState(renameSession.bind(null, slug), {});

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          name="name"
          defaultValue={currentName}
          required
          minLength={2}
          maxLength={40}
          className="h-11"
        />
        <SaveButton />
      </div>
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
    </form>
  );
}
