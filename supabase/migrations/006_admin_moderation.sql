-- ============================================================================
-- Cupid - Admin Moderation RLS Policies (prasadgswm23@gmail.com)
-- ============================================================================

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'prasadgswm23@gmail.com';
$$;

-- Allow platform admin to view, update, and delete any post_report
grant update, delete on public.post_reports to authenticated;

drop policy if exists "Users can view own post reports" on public.post_reports;
create policy "Users can view own post reports"
  on public.post_reports for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_platform_admin());

drop policy if exists "Admin can update post reports" on public.post_reports;
create policy "Admin can update post reports"
  on public.post_reports for update
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists "Admin can delete post reports" on public.post_reports;
create policy "Admin can delete post reports"
  on public.post_reports for delete
  to authenticated
  using (public.is_platform_admin());

-- Allow platform admin to delete any reported post
drop policy if exists "Users can delete own posts" on public.posts;
create policy "Users can delete own posts"
  on public.posts for delete
  to authenticated
  using (auth.uid() = author_id or public.is_platform_admin());
