-- Vidyra uses Google sign-in and checks ownership in FastAPI. Only the
-- backend connects to Postgres. Browser roles need no table policies.
-- Run after FastAPI, pgvector and the chat checkpointer have created their tables.
begin;
alter table public.files add column if not exists storage_key varchar(256);
alter table if exists public.users enable row level security;
alter table if exists public.courses enable row level security;
alter table if exists public.files enable row level security;
alter table if exists public.langchain_pg_collection enable row level security;
alter table if exists public.langchain_pg_embedding enable row level security;
alter table if exists public.checkpoint_migrations enable row level security;
alter table if exists public.checkpoints enable row level security;
alter table if exists public.checkpoint_blobs enable row level security;
alter table if exists public.checkpoint_writes enable row level security;
revoke all privileges on table
    public.users, public.courses, public.files,
    public.langchain_pg_collection, public.langchain_pg_embedding,
    public.checkpoint_migrations, public.checkpoints,
    public.checkpoint_blobs, public.checkpoint_writes
from anon, authenticated;
commit;
