-- Nachtrag zu migration.sql: Aufschlüsselung pro Person für die Detailansicht im Ranking.
-- Im Supabase SQL Editor ausführen (einmalig, gefahrlos erneut ausführbar).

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
