import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Supabase-Umgebungsvariablen fehlen. Bitte .env.local anhand von .env.local.example anlegen."
  );
}

// Kein Supabase Auth im Einsatz (Party-App ohne echtes Login), daher reicht ein
// einzelner Client mit dem öffentlichen Anon-Key für Server und Browser. Der
// Zugriffsschutz für Host-Aktionen läuft über die security-definer-Funktionen
// create_session/verify_host_token in der DB, nicht über einen Service-Role-Key.
export function createSupabaseClient() {
  return createClient(supabaseUrl!, supabaseAnonKey!, {
    auth: { persistSession: false },
  });
}

export type SessionPublic = {
  id: string;
  slug: string;
  name: string;
  created_at: string;
};

export type CreatedSession = SessionPublic & {
  host_token: string;
};

export type Profile = {
  id: string;
  session_id: string;
  username: string;
  avatar: string;
  created_at: string;
};

export type Drink = {
  id: string;
  session_id: string;
  name: string;
  emoji: string;
  sort_order: number;
};

export type DrinkLog = {
  id: string;
  session_id: string;
  profile_id: string;
  drink_id: string;
  created_at: string;
};

export type LeaderboardEntry = {
  id: string;
  session_id: string;
  username: string;
  avatar: string;
  drink_count: number;
  last_drink_at: string | null;
};

export type DrinkBreakdownEntry = {
  profile_id: string;
  session_id: string;
  drink_id: string;
  drink_name: string;
  drink_emoji: string;
  drink_count: number;
  last_drink_at: string;
};
