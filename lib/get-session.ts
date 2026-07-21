import { cookies } from "next/headers";
import { createSupabaseClient, type Profile, type SessionPublic } from "@/lib/supabase";
import { hostCookieName, profileCookieName } from "@/lib/profile-cookie";

export async function getSessionBySlug(slug: string): Promise<SessionPublic | null> {
  const supabase = createSupabaseClient();
  const { data } = await supabase
    .from("session_public")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  return data ?? null;
}

export async function getCurrentProfile(slug: string, sessionId: string): Promise<Profile | null> {
  const cookieStore = await cookies();
  const profileId = cookieStore.get(profileCookieName(slug))?.value;
  if (!profileId) return null;

  const supabase = createSupabaseClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .eq("session_id", sessionId)
    .maybeSingle();

  return data ?? null;
}

// Prüft Host-Zugriff entweder über einen explizit übergebenen Token (aus dem
// `?key=`-Query-Parameter beim ersten Besuch) oder, falls keiner mitgegeben
// wurde, über den zuvor gesetzten Host-Cookie. Gibt den benutzten Token mit
// zurück, damit der Aufrufer ihn bei Bedarf (erneut) als Cookie setzen kann.
export async function checkHostAccess(
  slug: string,
  explicitToken?: string
): Promise<{ authorized: boolean; token: string | null }> {
  let token = explicitToken ?? null;
  if (!token) {
    const cookieStore = await cookies();
    token = cookieStore.get(hostCookieName(slug))?.value ?? null;
  }
  if (!token) return { authorized: false, token: null };

  const supabase = createSupabaseClient();
  const { data } = await supabase.rpc("verify_host_token", {
    p_slug: slug,
    p_token: token,
  });

  return { authorized: data === true, token };
}
