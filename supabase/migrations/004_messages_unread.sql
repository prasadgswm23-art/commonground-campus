-- ============================================================================
-- Cupid - Unread Message Tracking (is_read + RLS UPDATE policy)
-- ============================================================================

alter table public.messages
  add column if not exists is_read boolean not null default false;

create index if not exists idx_messages_unread
  on public.messages(conversation_id, is_read)
  where is_read = false;

grant update (is_read) on public.messages to authenticated;

drop policy if exists "Recipients can mark messages as read" on public.messages;
create policy "Recipients can mark messages as read"
  on public.messages for update
  to authenticated
  using (
    auth.uid() <> sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.participant_one = auth.uid() or c.participant_two = auth.uid())
    )
  )
  with check (
    auth.uid() <> sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.participant_one = auth.uid() or c.participant_two = auth.uid())
    )
  );
