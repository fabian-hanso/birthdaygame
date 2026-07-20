-- Wer hat was getrunken? — Supabase-Schema
-- Im Supabase Dashboard unter "SQL Editor" ausführen (einmalig).

create extension if not exists "pgcrypto";

-- Ein Profil pro Gerät/Gast. Keine echte Auth, die ID lebt im Browser-Cookie.
-- Jedes Profilbild-Emoji darf nur einmal vergeben werden (profiles_avatar_unique).
create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  avatar text not null unique,
  created_at timestamptz not null default now()
);

-- Getränkekatalog, wird von dir gepflegt (Tabelle direkt im Supabase Table Editor bearbeiten).
create table if not exists drinks (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  emoji text not null,
  sort_order int not null default 0
);

-- Ein Log-Eintrag pro getrunkenem Getränk.
create table if not exists drink_logs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles (id) on delete cascade,
  drink_id uuid not null references drinks (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists drink_logs_profile_id_idx on drink_logs (profile_id);
create index if not exists drink_logs_created_at_idx on drink_logs (created_at);

-- Aggregierte Rangliste (Anzahl Getränke pro Person).
create or replace view leaderboard as
select
  p.id,
  p.username,
  p.avatar,
  count(dl.id) as drink_count,
  max(dl.created_at) as last_drink_at
from profiles p
left join drink_logs dl on dl.profile_id = p.id
group by p.id
order by drink_count desc, last_drink_at asc nulls last;

-- Aufschlüsselung pro Person: welches Getränk wie oft (für die Detailansicht im Ranking).
create or replace view drink_breakdown as
select
  dl.profile_id,
  d.id as drink_id,
  d.name as drink_name,
  d.emoji as drink_emoji,
  count(*) as drink_count,
  max(dl.created_at) as last_drink_at
from drink_logs dl
join drinks d on d.id = dl.drink_id
group by dl.profile_id, d.id, d.name, d.emoji;

-- Row Level Security
-- Hinweis: Es gibt keine echte Nutzer-Authentifizierung (Party-App, geteilter Anon-Key).
-- Jeder mit dem Link kann grundsätzlich Zeilen einsehen/anlegen. Für einen privaten
-- Geburtstag ist das ein akzeptabler Trade-off, nicht für sensible Daten geeignet.
alter table profiles enable row level security;
alter table drinks enable row level security;
alter table drink_logs enable row level security;

create policy "profiles are publicly readable" on profiles
  for select using (true);

create policy "anyone can create a profile" on profiles
  for insert with check (true);

create policy "drinks are publicly readable" on drinks
  for select using (true);

create policy "drink logs are publicly readable" on drink_logs
  for select using (true);

create policy "anyone can log a drink" on drink_logs
  for insert with check (true);

create policy "anyone can delete a drink log" on drink_logs
  for delete using (true);

-- Realtime: Änderungen an drink_logs live an die Ranking-Seite pushen.
alter publication supabase_realtime add table drink_logs;

-- Getränkekatalog befüllen (bei Bedarf einfach weitere Zeilen in der Tabelle ergänzen).
insert into drinks (name, emoji, sort_order) values
  ('Bier', '🍺', 10),
  ('Radler', '🍻', 20),
  ('Mojito', '🍹', 30),
  ('Feigling Shot', '🍸', 40),
  ('Klopfer', '🥃', 50)
on conflict do nothing;
