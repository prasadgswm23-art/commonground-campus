-- ============================================================================
-- Cupid - Direct Messaging (conversations + messages + RLS + Realtime)
-- ============================================================================

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  participant_one uuid not null references public.profiles(id) on delete cascade,
  participant_two uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (participant_one <> participant_two)
);

-- Prevent duplicate 1-on-1 conversations regardless of participant order
create unique index if not exists idx_conversations_pair
  on public.conversations (
    least(participant_one, participant_two),
    greatest(participant_one, participant_two)
  );

create index if not exists idx_conversations_p1 on public.conversations(participant_one);
create index if not exists idx_conversations_p2 on public.conversations(participant_two);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created
  on public.messages(conversation_id, created_at asc);

-- Keep conversation updated_at fresh when a new message arrives
create or replace function public.touch_conversation_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set updated_at = now()
  where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists trg_messages_touch_conversation on public.messages;
create trigger trg_messages_touch_conversation
  after insert on public.messages
  for each row execute function public.touch_conversation_on_message();

revoke execute on function public.touch_conversation_on_message() from public, anon, authenticated;

-- Grants & Row Level Security
grant select, insert on public.conversations to authenticated;
grant select, insert on public.messages to authenticated;

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Participants can view own conversations" on public.conversations;
create policy "Participants can view own conversations"
  on public.conversations for select
  to authenticated
  using (auth.uid() = participant_one or auth.uid() = participant_two);

drop policy if exists "Participants can create conversations" on public.conversations;
create policy "Participants can create conversations"
  on public.conversations for insert
  to authenticated
  with check (auth.uid() = participant_one or auth.uid() = participant_two);

drop policy if exists "Participants can view conversation messages" on public.messages;
create policy "Participants can view conversation messages"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.participant_one = auth.uid() or c.participant_two = auth.uid())
    )
  );

drop policy if exists "Participants can send messages" on public.messages;
create policy "Participants can send messages"
  on public.messages for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.participant_one = auth.uid() or c.participant_two = auth.uid())
    )
  );

-- Enable Supabase Realtime for live chat updates
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
