-- Lê Pra Mim — initial schema. Only REGISTERED users' data is stored here.
-- Anonymous analyses never touch the database or storage.
-- Every table has Row Level Security: a user can only see and change their own rows.

create table if not exists public.analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  doc_type text not null check (doc_type in ('aluguel', 'financeiro', 'desconhecido')),
  result jsonb not null,                 -- the Analysis object shown to the user
  doc_text_redacted text,                -- redacted text, kept only so saved chats keep working
  document_path text,                    -- storage path if the user also chose to save the original file
  created_at timestamptz not null default now()
);
create index if not exists analyses_user_idx on public.analyses (user_id, created_at desc);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references public.analyses (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 8000),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_analysis_idx on public.chat_messages (analysis_id, created_at);

alter table public.analyses enable row level security;
alter table public.chat_messages enable row level security;
alter table public.analyses force row level security;
alter table public.chat_messages force row level security;

-- Anonymous (not logged in) role gets nothing.
revoke all on public.analyses, public.chat_messages from anon;
grant select, insert, update, delete on public.analyses, public.chat_messages to authenticated;

create policy "analyses: owner reads" on public.analyses for select to authenticated using (user_id = auth.uid());
create policy "analyses: owner inserts" on public.analyses for insert to authenticated with check (user_id = auth.uid());
create policy "analyses: owner updates" on public.analyses for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "analyses: owner deletes" on public.analyses for delete to authenticated using (user_id = auth.uid());

create policy "messages: owner reads" on public.chat_messages for select to authenticated using (user_id = auth.uid());
create policy "messages: owner inserts" on public.chat_messages for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.analyses a where a.id = analysis_id and a.user_id = auth.uid()));
create policy "messages: owner deletes" on public.chat_messages for delete to authenticated using (user_id = auth.uid());

-- Private bucket for originals the user CHOSE to save. Files live under "<user_id>/...".
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos', 'documentos', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false;

create policy "documentos: owner reads" on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "documentos: owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "documentos: owner deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = auth.uid()::text);
