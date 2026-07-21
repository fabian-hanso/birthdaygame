"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { addDrink } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";

function AddButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="h-11 touch-manipulation">
      {pending ? "…" : "Hinzufügen"}
    </Button>
  );
}

export function AddDrinkForm({ slug }: { slug: string }) {
  const [state, formAction] = useActionState(addDrink.bind(null, slug), {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state.error) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          name="emoji"
          placeholder="🍹"
          required
          maxLength={4}
          className="h-11 w-16 touch-manipulation text-center text-xl"
        />
        <Input
          name="name"
          placeholder="Getränk"
          required
          maxLength={30}
          className="h-11 flex-1 touch-manipulation"
        />
        <AddButton />
      </div>
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
    </form>
  );
}
