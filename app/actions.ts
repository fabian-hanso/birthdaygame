"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseClient } from "@/lib/supabase";
import { PROFILE_COOKIE, PROFILE_COOKIE_MAX_AGE } from "@/lib/profile-cookie";

export type CreateProfileState = { error?: string };

export async function createProfile(
  _prevState: CreateProfileState,
  formData: FormData
): Promise<CreateProfileState> {
  const username = String(formData.get("username") ?? "").trim();
  const avatar = String(formData.get("avatar") ?? "").trim();

  if (username.length < 2 || username.length > 20) {
    return { error: "Name muss zwischen 2 und 20 Zeichen lang sein." };
  }
  if (!avatar) {
    return { error: "Bitte wähle ein Profilbild." };
  }

  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .from("profiles")
    .insert({ username, avatar })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      if (error.message.includes("avatar")) {
        return { error: "Dieses Profilbild ist gerade eben vergeben worden. Wähle ein anderes." };
      }
      return { error: `"${username}" ist schon vergeben. Wähle einen anderen Namen.` };
    }
    return { error: "Profil konnte nicht erstellt werden. Versuch's nochmal." };
  }

  const cookieStore = await cookies();
  cookieStore.set(PROFILE_COOKIE, data.id, {
    maxAge: PROFILE_COOKIE_MAX_AGE,
    sameSite: "lax",
    path: "/",
  });

  redirect("/drinks");
}

export async function logDrink(drinkId: string) {
  const cookieStore = await cookies();
  const profileId = cookieStore.get(PROFILE_COOKIE)?.value;
  if (!profileId) {
    redirect("/");
  }

  const supabase = createSupabaseClient();
  const { error } = await supabase
    .from("drink_logs")
    .insert({ profile_id: profileId, drink_id: drinkId });

  if (error) {
    throw new Error("Getränk konnte nicht gespeichert werden.");
  }

  revalidatePath("/drinks");
}

export async function undoLastDrink() {
  const cookieStore = await cookies();
  const profileId = cookieStore.get(PROFILE_COOKIE)?.value;
  if (!profileId) {
    redirect("/");
  }

  const supabase = createSupabaseClient();
  const { data: lastLog } = await supabase
    .from("drink_logs")
    .select("id")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lastLog) {
    await supabase.from("drink_logs").delete().eq("id", lastLog.id);
  }

  revalidatePath("/drinks");
}
