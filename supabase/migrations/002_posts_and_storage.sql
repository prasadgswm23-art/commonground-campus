-- ============================================================================
-- Cupid - Posts Table, RLS Policies & Post Images Storage Bucket
-- ============================================================================

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  college_id uuid references public.colleges(id) on delete set null,
  department_id uuid references public.departments(id) on delete set null,
  post_type text not null default 'update'
    check (post_type in ('update', 'photo', 'achievement', 'talent', 'question', 'official')),
  content text not null,
  image_url text,
  is_official boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_author_id on public.posts(author_id);
create index if not exists idx_posts_college_id on public.posts(college_id);
create index if not exists idx_posts_department_id on public.posts(department_id);
create index if not exists idx_posts_created_at on public.posts(created_at desc);

drop trigger if exists trg_posts_updated_at on public.posts;
create trigger trg_posts_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- Grants & Row Level Security
grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;

alter table public.posts enable row level security;

drop policy if exists "Posts are visible when author profile is visible" on public.posts;
create policy "Posts are visible when author profile is visible"
  on public.posts for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = posts.author_id
    )
  );

drop policy if exists "Authenticated users can create own posts" on public.posts;
create policy "Authenticated users can create own posts"
  on public.posts for insert
  to authenticated
  with check (
    auth.uid() = author_id
    and is_official = false
  );

drop policy if exists "Users can update own posts" on public.posts;
create policy "Users can update own posts"
  on public.posts for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id and is_official = false);

drop policy if exists "Users can delete own posts" on public.posts;
create policy "Users can delete own posts"
  on public.posts for delete
  to authenticated
  using (auth.uid() = author_id);

-- ============================================================================
-- STORAGE BUCKET FOR POST IMAGES (5 MB limit, JPEG/PNG/WebP only)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'post-images',
  'post-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Post images are publicly readable" on storage.objects;
create policy "Post images are publicly readable"
  on storage.objects for select
  to public
  using (bucket_id = 'post-images');

drop policy if exists "Users can upload own post images" on storage.objects;
create policy "Users can upload own post images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own post images" on storage.objects;
create policy "Users can update own post images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own post images" on storage.objects;
create policy "Users can delete own post images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
