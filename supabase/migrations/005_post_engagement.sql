-- ============================================================================
-- Cupid - Post Engagement (post_likes, post_comments, post_reports + RLS)
-- ============================================================================

-- 1. POST LIKES
create table if not exists public.post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create index if not exists idx_post_likes_post_id on public.post_likes(post_id);
create index if not exists idx_post_likes_user_id on public.post_likes(user_id);

grant select on public.post_likes to anon, authenticated;
grant insert, delete on public.post_likes to authenticated;

alter table public.post_likes enable row level security;

drop policy if exists "Post likes are visible when post is visible" on public.post_likes;
create policy "Post likes are visible when post is visible"
  on public.post_likes for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_likes.post_id
    )
  );

drop policy if exists "Users can like visible posts" on public.post_likes;
create policy "Users can like visible posts"
  on public.post_likes for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.posts p
      where p.id = post_likes.post_id
    )
  );

drop policy if exists "Users can unlike own likes" on public.post_likes;
create policy "Users can unlike own likes"
  on public.post_likes for delete
  to authenticated
  using (auth.uid() = user_id);

-- 2. POST COMMENTS
create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_post_comments_post_created
  on public.post_comments(post_id, created_at asc);
create index if not exists idx_post_comments_author_id
  on public.post_comments(author_id);

grant select on public.post_comments to anon, authenticated;
grant insert, delete on public.post_comments to authenticated;

alter table public.post_comments enable row level security;

drop policy if exists "Post comments are visible when post is visible" on public.post_comments;
create policy "Post comments are visible when post is visible"
  on public.post_comments for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.posts p
      where p.id = post_comments.post_id
    )
  );

drop policy if exists "Users can comment on visible posts" on public.post_comments;
create policy "Users can comment on visible posts"
  on public.post_comments for insert
  to authenticated
  with check (
    auth.uid() = author_id
    and exists (
      select 1 from public.posts p
      where p.id = post_comments.post_id
    )
  );

drop policy if exists "Users can delete own comments" on public.post_comments;
create policy "Users can delete own comments"
  on public.post_comments for delete
  to authenticated
  using (auth.uid() = author_id);

-- 3. POST REPORTS
create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('Spam', 'Vulgar/18+', 'Harassment', 'Misinformation', 'Other')),
  details text not null default '',
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved')),
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);

create index if not exists idx_post_reports_post_id on public.post_reports(post_id);
create index if not exists idx_post_reports_reporter_id on public.post_reports(reporter_id);

grant select, insert on public.post_reports to authenticated;

alter table public.post_reports enable row level security;

drop policy if exists "Users can view own post reports" on public.post_reports;
create policy "Users can view own post reports"
  on public.post_reports for select
  to authenticated
  using (auth.uid() = reporter_id);

drop policy if exists "Users can submit post reports" on public.post_reports;
create policy "Users can submit post reports"
  on public.post_reports for insert
  to authenticated
  with check (
    auth.uid() = reporter_id
    and exists (
      select 1 from public.posts p
      where p.id = post_reports.post_id
    )
  );
