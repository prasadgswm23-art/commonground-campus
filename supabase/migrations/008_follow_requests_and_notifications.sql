-- ============================================================================
-- Cupid - Follow Requests Enforcement + In-App Notifications + Realtime
-- ============================================================================

-- 1. Enforce private profile -> pending follow request on the backend
create or replace function public.enforce_follow_request_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_visibility text;
begin
  select profile_visibility into target_visibility
  from public.profiles
  where id = new.following_id;

  if target_visibility = 'private' then
    new.status := 'pending';
  else
    new.status := 'accepted';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_follows_enforce_status on public.follows;
create trigger trg_follows_enforce_status
  before insert on public.follows
  for each row execute function public.enforce_follow_request_status();

revoke execute on function public.enforce_follow_request_status() from public, anon, authenticated;

-- 2. NOTIFICATIONS TABLE
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete cascade,
  type text not null check (type in ('follow', 'follow_request', 'follow_accept', 'like', 'comment')),
  entity_id uuid,
  message text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient_created
  on public.notifications(recipient_id, created_at desc);
create index if not exists idx_notifications_unread
  on public.notifications(recipient_id, is_read)
  where is_read = false;

grant select, insert, update, delete on public.notifications to authenticated;

alter table public.notifications enable row level security;

drop policy if exists "Users can view own notifications" on public.notifications;
create policy "Users can view own notifications"
  on public.notifications for select
  to authenticated
  using ((select auth.uid()) = recipient_id);

drop policy if exists "Users can create notifications as actor" on public.notifications;
create policy "Users can create notifications as actor"
  on public.notifications for insert
  to authenticated
  with check ((select auth.uid()) = actor_id);

drop policy if exists "Users can mark own notifications read" on public.notifications;
create policy "Users can mark own notifications read"
  on public.notifications for update
  to authenticated
  using ((select auth.uid()) = recipient_id)
  with check ((select auth.uid()) = recipient_id);

drop policy if exists "Users can delete own notifications" on public.notifications;
create policy "Users can delete own notifications"
  on public.notifications for delete
  to authenticated
  using ((select auth.uid()) = recipient_id);

-- 3. AUTOMATIC NOTIFICATION TRIGGERS

create or replace function public.notify_on_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (recipient_id, actor_id, type, entity_id, message)
    values (
      new.following_id,
      new.follower_id,
      case when new.status = 'pending' then 'follow_request' else 'follow' end,
      new.id,
      case when new.status = 'pending' then 'requested to follow you' else 'started following you' end
    );
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted' then
    insert into public.notifications (recipient_id, actor_id, type, entity_id, message)
    values (
      new.follower_id,
      new.following_id,
      'follow_accept',
      new.id,
      'accepted your follow request'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_on_follow on public.follows;
create trigger trg_notify_on_follow
  after insert or update on public.follows
  for each row execute function public.notify_on_follow();

revoke execute on function public.notify_on_follow() from public, anon, authenticated;

create or replace function public.notify_on_post_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  post_owner uuid;
begin
  select author_id into post_owner from public.posts where id = new.post_id;
  if post_owner is not null and post_owner <> new.user_id then
    insert into public.notifications (recipient_id, actor_id, type, entity_id, message)
    values (post_owner, new.user_id, 'like', new.post_id, 'liked your post');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_on_post_like on public.post_likes;
create trigger trg_notify_on_post_like
  after insert on public.post_likes
  for each row execute function public.notify_on_post_like();

revoke execute on function public.notify_on_post_like() from public, anon, authenticated;

create or replace function public.notify_on_post_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  post_owner uuid;
begin
  select author_id into post_owner from public.posts where id = new.post_id;
  if post_owner is not null and post_owner <> new.author_id then
    insert into public.notifications (recipient_id, actor_id, type, entity_id, message)
    values (post_owner, new.author_id, 'comment', new.post_id, 'commented on your post');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_on_post_comment on public.post_comments;
create trigger trg_notify_on_post_comment
  after insert on public.post_comments
  for each row execute function public.notify_on_post_comment();

revoke execute on function public.notify_on_post_comment() from public, anon, authenticated;

-- 4. Enable Realtime on public.notifications
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
