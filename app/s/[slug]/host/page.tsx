import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getSessionBySlug, checkHostAccess } from "@/lib/get-session";
import { createSupabaseClient, type Drink } from "@/lib/supabase";
import { ClaimHostCookie } from "@/app/s/[slug]/host/claim-host-cookie";
import { RenameSessionForm } from "@/app/s/[slug]/host/rename-session-form";
import { AddDrinkForm } from "@/app/s/[slug]/host/add-drink-form";
import { DrinkList } from "@/app/s/[slug]/host/drink-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

async function getOrigin() {
  const headersList = await headers();
  const host = headersList.get("x-forwarded-host") ?? headersList.get("host");
  const protocol = headersList.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${host}`;
}

export default async function HostPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ key?: string }>;
}) {
  const { slug } = await params;
  const { key } = await searchParams;

  const session = await getSessionBySlug(slug);
  if (!session) {
    notFound();
  }

  const { authorized } = await checkHostAccess(slug, key);

  if (!authorized) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-4xl">🔒</p>
        <h1 className="mt-4 text-xl font-bold">Kein Zugriff</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Für diese Seite brauchst du den geheimen Host-Link, den du beim Erstellen
          der Party bekommen hast.
        </p>
      </div>
    );
  }

  const supabase = createSupabaseClient();
  const { data: drinks } = (await supabase
    .from("drinks")
    .select("*")
    .eq("session_id", session.id)
    .order("sort_order")) as { data: Drink[] | null };

  const origin = await getOrigin();
  const joinUrl = `${origin}/s/${slug}`;
  const qrDataUrl = await QRCode.toDataURL(joinUrl, { margin: 1, width: 240 });

  return (
    <div className="flex flex-1 flex-col px-6 py-10">
      {key && <ClaimHostCookie slug={slug} token={key} />}

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">🎛️ Host-Dashboard</h1>
          <Button
            render={<Link href={`/s/${slug}/ranking`} />}
            variant="outline"
            className="h-11 touch-manipulation px-4"
          >
            🏆 Ranking
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Party-Name</CardTitle>
          </CardHeader>
          <CardContent>
            <RenameSessionForm slug={slug} currentName={session.name} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Gäste einladen</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt="QR-Code zum Beitreten"
              width={240}
              height={240}
              className="rounded-xl"
            />
            <p className="break-all text-center text-sm text-muted-foreground">{joinUrl}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Getränkekatalog</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <DrinkList slug={slug} drinks={drinks ?? []} />
            <AddDrinkForm slug={slug} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
