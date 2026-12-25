-- ============================================================================
-- Cupid - Posts DELETE RLS Policy (Own Posts + Admin Moderation)
-- ============================================================================

grant delete on public.posts to authenticated;

drop policy if exists "Users can delete own posts" on public.posts;
create policy "Users can delete own posts"
  on public.posts for delete
  to authenticated
  using ((select auth.uid()) = author_id or public.is_platform_admin());
