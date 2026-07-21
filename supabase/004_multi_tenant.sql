-- Multi-Tenant-Umbau: beliebig viele Hosts/Sessions statt einer globalen Party.
-- Voraussetzung: migration.sql, 002_add_drink_breakdown_view.sql und
-- 003_unique_avatar.sql wurden bereits ausgeführt.
-- Im Supabase SQL Editor ausführen (einmalig). Danach im Output-Bereich nach
-- "Migrated session slug: ..." suchen — das ist Slug + Host-Token für die
-- bisherige Party, die automatisch in eine neue Session übernommen wird.

-- 1) sessions-Tabelle --------------------------------------------------------
create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  host_token uuid not null default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

alter table sessions enable row level security;
-- Bewusst KEINE Policies für anon: sessions (und damit host_token) sind nur
-- über die security-definer-Funktionen unten erreichbar, nie per direktem
-- select/insert über den öffentlichen Anon-Key. Sonst könnte jeder per REST-
-- API `select * from sessions` fremde Host-Tokens auslesen.

create or replace view session_public as
  select id, slug, name, created_at from sessions;

create or replace function verify_host_token(p_slug text, p_token uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from sessions where slug = p_slug and host_token = p_token
  );
$$;

grant execute on function verify_host_token(text, uuid) to anon;

-- 2) session_id auf bestehenden Tabellen -------------------------------------
alter table drinks add column if not exists session_id uuid references sessions (id) on delete cascade;
alter table profiles add column if not exists session_id uuid references sessions (id) on delete cascade;
alter table drink_logs add column if not exists session_id uuid references sessions (id) on delete cascade;

-- 3) create_session-RPC (legt Session an + seedet Standard-Getränkekatalog) --
create or replace function create_session(p_name text)
returns table (id uuid, slug text, host_token uuid, name text, created_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text;
  v_id uuid;
begin
  loop
    v_slug := substr(md5(random()::text || clock_timestamp()::text), 1, 8);
    begin
      insert into sessions (slug, name) values (v_slug, p_name)
      returning sessions.id into v_id;
      exit;
    exception when unique_violation then
      -- Slug-Kollision (extrem unwahrscheinlich bei 36^8 Kombinationen) -> retry
    end;
  end loop;

  insert into drinks (session_id, name, emoji, sort_order) values
    (v_id, 'Bier', '🍺', 10),
    (v_id, 'Radler', '🍻', 20),
    (v_id, 'Mojito', '🍹', 30),
    (v_id, 'Feigling Shot', '🍸', 40),
    (v_id, 'Klopfer', '🥃', 50);

  return query
    select sessions.id, sessions.slug, sessions.host_token, sessions.name, sessions.created_at
    from sessions where sessions.id = v_id;
end;
$$;

grant execute on function create_session(text) to anon;

-- Host-Aktionen (Umbenennen, Getränkekatalog pflegen) laufen ebenfalls über
-- security-definer-Funktionen, die den Host-Token intern prüfen. `drinks`
-- bekommt bewusst KEINE insert/delete-Policy für anon — sonst könnte jeder
-- über die REST-API fremde Getränkekataloge manipulieren.
create or replace function rename_session(p_slug text, p_token uuid, p_name text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not verify_host_token(p_slug, p_token) then
    return false;
  end if;
  update sessions set name = p_name where slug = p_slug;
  return true;
end;
$$;

grant execute on function rename_session(text, uuid, text) to anon;

create or replace function add_drink(p_slug text, p_token uuid, p_name text, p_emoji text)
returns table (id uuid, name text, emoji text, sort_order int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session_id uuid;
  v_next_sort int;
  v_drink_id uuid;
begin
  if not verify_host_token(p_slug, p_token) then
    raise exception 'invalid host token';
  end if;

  select sessions.id into v_session_id from sessions where slug = p_slug;
  select coalesce(max(drinks.sort_order), 0) + 10 into v_next_sort
    from drinks where drinks.session_id = v_session_id;

  insert into drinks (session_id, name, emoji, sort_order)
    values (v_session_id, p_name, p_emoji, v_next_sort)
    returning drinks.id into v_drink_id;

  return query select drinks.id, drinks.name, drinks.emoji, drinks.sort_order
    from drinks where drinks.id = v_drink_id;
end;
$$;

grant execute on function add_drink(text, uuid, text, text) to anon;

create or replace function delete_drink(p_slug text, p_token uuid, p_drink_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session_id uuid;
begin
  if not verify_host_token(p_slug, p_token) then
    return false;
  end if;

  select sessions.id into v_session_id from sessions where slug = p_slug;
  delete from drinks where drinks.id = p_drink_id and drinks.session_id = v_session_id;
  return true;
end;
$$;

grant execute on function delete_drink(text, uuid, uuid) to anon;

-- 4) Bestehende Daten in eine Default-Session migrieren ----------------------
do $$
declare
  v_default_id uuid;
  v_default_slug text;
  v_default_token uuid;
begin
  if exists (select 1 from profiles where session_id is null)
     or exists (select 1 from drinks where session_id is null) then

    v_default_slug := substr(md5(random()::text || clock_timestamp()::text), 1, 8);
    insert into sessions (slug, name) values (v_default_slug, 'Meine Party')
    returning id, host_token into v_default_id, v_default_token;

    update drinks set session_id = v_default_id where session_id is null;
    update profiles set session_id = v_default_id where session_id is null;
    update drink_logs dl set session_id = p.session_id
      from profiles p where p.id = dl.profile_id and dl.session_id is null;

    raise notice 'Migrated session slug: %, host_token: %', v_default_slug, v_default_token;
  end if;
end $$;

-- 5) NOT NULL erzwingen + Unique-Constraints pro Session ---------------------
alter table drinks alter column session_id set not null;
alter table profiles alter column session_id set not null;
alter table drink_logs alter column session_id set not null;

alter table profiles drop constraint if exists profiles_username_key;
alter table profiles drop constraint if exists profiles_avatar_unique;
alter table profiles drop constraint if exists profiles_avatar_key;
alter table profiles add constraint profiles_session_username_unique unique (session_id, username);
alter table profiles add constraint profiles_session_avatar_unique unique (session_id, avatar);

create index if not exists drinks_session_id_idx on drinks (session_id);
create index if not exists profiles_session_id_idx on profiles (session_id);
create index if not exists drink_logs_session_id_idx on drink_logs (session_id);

-- 6) Views um session_id erweitern (für serverseitiges Filtern pro Session) --
-- `create or replace view` darf keine Spalten mitten in der Liste einfügen/
-- umsortieren (nur am Ende anhängen) -- deshalb hier drop+create statt replace.
drop view if exists leaderboard;
create view leaderboard as
select
  p.id,
  p.session_id,
  p.username,
  p.avatar,
  count(dl.id) as drink_count,
  max(dl.created_at) as last_drink_at
from profiles p
left join drink_logs dl on dl.profile_id = p.id
group by p.id
order by drink_count desc, last_drink_at asc nulls last;

drop view if exists drink_breakdown;
create view drink_breakdown as
select
  dl.profile_id,
  p.session_id,
  d.id as drink_id,
  d.name as drink_name,
  d.emoji as drink_emoji,
  count(*) as drink_count,
  max(dl.created_at) as last_drink_at
from drink_logs dl
join drinks d on d.id = dl.drink_id
join profiles p on p.id = dl.profile_id
group by dl.profile_id, p.session_id, d.id, d.name, d.emoji;
