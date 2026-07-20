-- Nachtrag zu migration.sql: jedes Profilbild-Emoji darf nur einmal vergeben werden.
-- Im Supabase SQL Editor ausführen (einmalig).
--
-- Falls das fehlschlägt, weil zwei bestehende Profile schon dasselbe Emoji haben,
-- musst du vorher manuell eines der Profile im Table Editor auf ein anderes Emoji ändern.
alter table profiles add constraint profiles_avatar_unique unique (avatar);
