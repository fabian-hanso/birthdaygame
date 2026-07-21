import { CreateSessionForm } from "@/app/create-session-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <p className="text-5xl">🍻</p>
          <CardTitle className="mt-2 text-2xl">Wer hat was getrunken?</CardTitle>
          <CardDescription>
            Erstelle eine Party und lade deine Freunde per Link oder QR-Code ein –
            jeder trackt live, was er getrunken hat.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateSessionForm />
        </CardContent>
      </Card>
    </div>
  );
}
