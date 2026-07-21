"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseClient, type CreatedSession } from "@/lib/supabase";
import { getSessionBySlug } from "@/lib/get-session";
import {
  hostCookieName,
  profileCookieName,
  SESSION_COOKIE_MAX_AGE,
} from "@/lib/profile-cookie";

export type FormState = { error?: string };

export async function createSession(
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 40) {
    return { error: "Name muss zwischen 2 und 40 Zeichen lang sein." };
  }

  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .rpc("create_session", { p_name: name })
    .single<CreatedSession>();

  if (error || !data) {
    return { error: "Party konnte nicht erstellt werden. Versuch's nochmal." };
  }

  const cookieStore = await cookies();
  cookieStore.set(hostCookieName(data.slug), data.host_token, {
    maxAge: SESSION_COOKIE_MAX_AGE,
    sameSite: "lax",
    path: "/",
  });

  redirect(`/s/${data.slug}/host`);
}

export async function createProfile(
  slug: string,
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const username = String(formData.get("username") ?? "").trim();
  const avatar = String(formData.get("avatar") ?? "").trim();

  if (username.length < 2 || username.length > 20) {
    return { error: "Name muss zwischen 2 und 20 Zeichen lang sein." };
  }
  if (!avatar) {
    return { error: "Bitte wähle ein Profilbild." };
  }

  const session = await getSessionBySlug(slug);
  if (!session) {
    return { error: "Diese Party wurde nicht gefunden." };
  }

  const supabase = createSupabaseClient();
  const { data, error } = await supabase
    .from("profiles")
    .insert({ username, avatar, session_id: session.id })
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
  cookieStore.set(profileCookieName(slug), data.id, {
    maxAge: SESSION_COOKIE_MAX_AGE,
    sameSite: "lax",
    path: "/",
  });

  redirect(`/s/${slug}/drinks`);
}

export async function logDrink(slug: string, drinkId: string) {
  const cookieStore = await cookies();
  const profileId = cookieStore.get(profileCookieName(slug))?.value;
  if (!profileId) {
    redirect(`/s/${slug}`);
  }

  const supabase = createSupabaseClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, session_id")
    .eq("id", profileId)
    .maybeSingle();

  if (!profile) {
    redirect(`/s/${slug}`);
  }

  const { error } = await supabase.from("drink_logs").insert({
    profile_id: profile.id,
    drink_id: drinkId,
    session_id: profile.session_id,
  });

  if (error) {
    throw new Error("Getränk konnte nicht gespeichert werden.");
  }

  revalidatePath(`/s/${slug}/drinks`);
}

export async function undoLastDrink(slug: string) {
  const cookieStore = await cookies();
  const profileId = cookieStore.get(profileCookieName(slug))?.value;
  if (!profileId) {
    redirect(`/s/${slug}`);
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

  revalidatePath(`/s/${slug}/drinks`);
}

export async function renameSession(
  slug: string,
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 40) {
    return { error: "Name muss zwischen 2 und 40 Zeichen lang sein." };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(hostCookieName(slug))?.value;
  if (!token) {
    return { error: "Kein Host-Zugriff." };
  }

  const supabase = createSupabaseClient();
  const { data, error } = await supabase.rpc("rename_session", {
    p_slug: slug,
    p_token: token,
    p_name: name,
  });

  if (error || data !== true) {
    return { error: "Umbenennen fehlgeschlagen." };
  }

  revalidatePath(`/s/${slug}/host`);
  return {};
}

export async function addDrink(
  slug: string,
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim();
  const emoji = String(formData.get("emoji") ?? "").trim();

  if (!name || name.length > 30) {
    return { error: "Name muss zwischen 1 und 30 Zeichen lang sein." };
  }
  if (!emoji) {
    return { error: "Bitte ein Emoji angeben." };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(hostCookieName(slug))?.value;
  if (!token) {
    return { error: "Kein Host-Zugriff." };
  }

  const supabase = createSupabaseClient();
  const { error } = await supabase.rpc("add_drink", {
    p_slug: slug,
    p_token: token,
    p_name: name,
    p_emoji: emoji,
  });

  if (error) {
    return { error: "Getränk konnte nicht hinzugefügt werden." };
  }

  revalidatePath(`/s/${slug}/host`);
  return {};
}

// Persistiert einen per `?key=` mitgegebenen Host-Token als Cookie, damit der
// Host die Verwaltungsseite künftig ohne den Token in der URL erneut öffnen
// kann. Wird von einem winzigen Client Component beim ersten Rendern der
// Host-Seite aufgerufen (siehe app/s/[slug]/host/claim-host-cookie.tsx).
export async function claimHost(slug: string, token: string) {
  const supabase = createSupabaseClient();
  const { data } = await supabase.rpc("verify_host_token", {
    p_slug: slug,
    p_token: token,
  });

  if (data === true) {
    const cookieStore = await cookies();
    cookieStore.set(hostCookieName(slug), token, {
      maxAge: SESSION_COOKIE_MAX_AGE,
      sameSite: "lax",
      path: "/",
    });
  }
}

export async function deleteDrink(slug: string, drinkId: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get(hostCookieName(slug))?.value;
  if (!token) return;

  const supabase = createSupabaseClient();
  await supabase.rpc("delete_drink", {
    p_slug: slug,
    p_token: token,
    p_drink_id: drinkId,
  });

  revalidatePath(`/s/${slug}/host`);
}
