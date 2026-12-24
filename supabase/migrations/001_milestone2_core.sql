-- ============================================================================
-- CommonGround - Milestone 2 Core Schema, RLS Policies, Triggers & Storage
-- Run this script once in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. COLLEGES
create table if not exists public.colleges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  short_name text not null,
  city text not null,
  state text not null,
  description text not null default '',
  is_verified boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. DEPARTMENTS
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.colleges(id) on delete cascade,
  name text not null,
  code text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  unique (college_id, code)
);

create index if not exists idx_departments_college_id on public.departments(college_id);

-- 3. PROFILES (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text not null default '',
  display_name text not null default '',
  bio text not null default '',
  avatar_url text,
  college_id uuid references public.colleges(id) on delete set null,
  department_id uuid references public.departments(id) on delete set null,
  course text not null default '',
  academic_year text not null default '1st Year',
  city text not null default '',
  hometown text,
  show_hometown boolean not null default false,
  languages text[] not null default '{}',
  show_languages boolean not null default false,
  interests text[] not null default '{}',
  talents text[] not null default '{}',
  goals text[] not null default '{}',
  profile_visibility text not null default 'public'
    check (profile_visibility in ('public', 'college_only', 'private')),
  messaging_permission text not null default 'everyone'
    check (messaging_permission in ('everyone', 'followers', 'college_only', 'none')),
  role text not null default 'student'
    check (role in ('student', 'faculty', 'college_admin', 'platform_admin')),
  affiliation_status text not null default 'Member'
    check (affiliation_status in ('Member', 'Verified Student', 'Verified Faculty', 'College Admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_college_id on public.profiles(college_id);
create index if not exists idx_profiles_department_id on public.profiles(department_id);
create index if not exists idx_profiles_username on public.profiles(username);

-- 4. FOLLOWS
create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'accepted' check (status in ('accepted', 'pending')),
  created_at timestamptz not null default now(),
  unique (follower_id, following_id),
  check (follower_id <> following_id)
);

create index if not exists idx_follows_follower_id on public.follows(follower_id);
create index if not exists idx_follows_following_id on public.follows(following_id);

-- ============================================================================
-- TRIGGERS: updated_at, safe profile auto-creation, and role protection
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Prevent users from escalating their own role or official affiliation via client updates
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is not null and auth.uid() = new.id then
    new.role := old.role;
    new.affiliation_status := old.affiliation_status;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_protect_role on public.profiles;
create trigger trg_profiles_protect_role
  before update on public.profiles
  for each row execute function public.prevent_role_self_escalation();

-- Automatically create a starter profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_name text;
  generated_username text;
  selected_college_id uuid;
begin
  raw_name := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), 'Student');
  generated_username := lower(regexp_replace(split_part(new.email, '@', 1), '[^a-zA-Z0-9_]', '', 'g'))
    || '_' || substr(replace(new.id::text, '-', ''), 1, 6);

  begin
    selected_college_id := nullif(new.raw_user_meta_data->>'college_id', '')::uuid;
  exception when invalid_text_representation then
    selected_college_id := null;
  end;

  insert into public.profiles (
    id,
    username,
    full_name,
    display_name,
    college_id,
    role,
    affiliation_status
  )
  values (
    new.id,
    generated_username,
    raw_name,
    raw_name,
    selected_college_id,
    'student',
    'Member'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) & TABLE GRANTS
-- ============================================================================

grant usage on schema public to anon, authenticated;
grant select on public.colleges, public.departments to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.follows to authenticated;

alter table public.colleges enable row level security;
alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.follows enable row level security;

-- Colleges & Departments: readable by everyone, managed only by DB admins
drop policy if exists "Colleges are publicly readable" on public.colleges;
create policy "Colleges are publicly readable"
  on public.colleges for select
  to anon, authenticated
  using (true);

drop policy if exists "Departments are publicly readable" on public.departments;
create policy "Departments are publicly readable"
  on public.departments for select
  to anon, authenticated
  using (true);

create or replace function public.get_my_college_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select college_id from public.profiles where id = auth.uid();
$$;

-- Profiles: respect visibility settings
drop policy if exists "Profiles respect visibility" on public.profiles;
create policy "Profiles respect visibility"
  on public.profiles for select
  to anon, authenticated
  using (
    profile_visibility = 'public'
    or auth.uid() = id
    or (
      profile_visibility = 'college_only'
      and auth.uid() is not null
      and profiles.college_id is not null
      and profiles.college_id = public.get_my_college_id()
    )
    or (
      profile_visibility = 'private'
      and auth.uid() is not null
      and exists (
        select 1 from public.follows f
        where f.follower_id = auth.uid()
          and f.following_id = profiles.id
          and f.status = 'accepted'
      )
    )
  );

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id and role = 'student');

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Follows: authenticated users can read accepted follows or their own requests
drop policy if exists "Follows are readable" on public.follows;
create policy "Follows are readable"
  on public.follows for select
  to authenticated
  using (
    status = 'accepted'
    or auth.uid() = follower_id
    or auth.uid() = following_id
  );

drop policy if exists "Users can follow others" on public.follows;
create policy "Users can follow others"
  on public.follows for insert
  to authenticated
  with check (auth.uid() = follower_id and follower_id <> following_id);

drop policy if exists "Users can update incoming follow requests" on public.follows;
create policy "Users can update incoming follow requests"
  on public.follows for update
  to authenticated
  using (auth.uid() = following_id)
  with check (auth.uid() = following_id);

drop policy if exists "Users can unfollow or remove follower" on public.follows;
create policy "Users can unfollow or remove follower"
  on public.follows for delete
  to authenticated
  using (auth.uid() = follower_id or auth.uid() = following_id);

-- ============================================================================
-- STORAGE BUCKET FOR PROFILE AVATARS (2 MB limit, JPEG/PNG/WebP only)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Avatar images are publicly readable" on storage.objects;
create policy "Avatar images are publicly readable"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "Users can upload own avatar" on storage.objects;
create policy "Users can upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own avatar" on storage.objects;
create policy "Users can update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own avatar" on storage.objects;
create policy "Users can delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- SEED DATA: Initial Colleges & Departments
-- ============================================================================

insert into public.colleges (slug, name, short_name, city, state, description)
values
  (
    'st-xaviers-institute',
    'St. Xavier''s Institute of Science & Arts',
    'SXI',
    'Mumbai',
    'Maharashtra',
    'Autonomous undergraduate and postgraduate campus known for Computer Science, Data Science, Literature, and active student research clubs.'
  ),
  (
    'national-institute-tech-pune',
    'Pune Institute of Engineering & Computing',
    'PIEC',
    'Pune',
    'Maharashtra',
    'Engineering and applied computing campus with strong robotics, hackathon, and startup-builder communities.'
  ),
  (
    'bengaluru-city-university',
    'Bengaluru City Science College',
    'BCSC',
    'Bengaluru',
    'Karnataka',
    'Urban science and liberal arts college connecting students across biotechnology, computer applications, and design.'
  )
on conflict (slug) do nothing;

insert into public.departments (college_id, name, code, description)
select id, 'Computer Science', 'CS', 'BSc & MSc Computer Science, Algorithms, Systems, and Open Source Lab.'
from public.colleges where slug = 'st-xaviers-institute'
on conflict (college_id, code) do nothing;

insert into public.departments (college_id, name, code, description)
select id, 'Data Science & Mathematics', 'DSM', 'Applied Statistics, Machine Learning Foundations, and Quantitative Modeling.'
from public.colleges where slug = 'st-xaviers-institute'
on conflict (college_id, code) do nothing;

insert into public.departments (college_id, name, code, description)
select id, 'Media & Communication', 'MC', 'Digital Journalism, Visual Storytelling, and Campus Broadcasting.'
from public.colleges where slug = 'st-xaviers-institute'
on conflict (college_id, code) do nothing;

insert into public.departments (college_id, name, code, description)
select id, 'Computer Engineering', 'CE', 'Software Architecture, Embedded Systems, and Cloud Infrastructure.'
from public.colleges where slug = 'national-institute-tech-pune'
on conflict (college_id, code) do nothing;

insert into public.departments (college_id, name, code, description)
select id, 'Electronics & Robotics', 'ER', 'Autonomous Drones, PCB Design, and Hardware Prototyping.'
from public.colleges where slug = 'national-institute-tech-pune'
on conflict (college_id, code) do nothing;

insert into public.departments (college_id, name, code, description)
select id, 'Computer Applications', 'BCA', 'Full-Stack Web Development, UI Engineering, and Mobile Systems.'
from public.colleges where slug = 'bengaluru-city-university'
on conflict (college_id, code) do nothing;

insert into public.departments (college_id, name, code, description)
select id, 'Biotechnology', 'BT', 'Genomics, Bioinformatics, and Lab Instrumentation.'
from public.colleges where slug = 'bengaluru-city-university'
on conflict (college_id, code) do nothing;
