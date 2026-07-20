import { cookies } from "next/headers";
import { createSupabaseClient, type Profile } from "@/lib/supabase";
import { PROFILE_COOKIE } from "@/lib/profile-cookie";

export async function getCurrentProfile(): Promise<Profile | null> {
  const cookieStore = await cookies();
  const profileId = cookieStore.get(PROFILE_COOKIE)?.value;
  if (!profileId) return null;

  const supabase = createSupabaseClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .maybeSingle();

  return data ?? null;
}
