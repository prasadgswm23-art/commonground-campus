"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { User } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ProfileView } from "@/components/social/ProfileView";
import { ButtonLink, Card, EmptyState } from "@/components/ui/Primitives";
import { sampleProfiles } from "@/data/sampleData";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  mapDbPostToPost,
  mapDbProfileToUserProfile,
  type DbPostRow,
  type DbProfileRow,
} from "@/lib/supabase/queries";
import type { Post, UserProfile } from "@/types/domain";

function UserProfileContent() {
  const params = useParams<{ username: string }>();
  const username = params?.username ?? "";

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<Post[] | undefined>(undefined);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [followStatus, setFollowStatus] = useState<"none" | "pending" | "accepted">(
    "none"
  );

  useEffect(() => {
    const load = async () => {
      if (isSupabaseConfigured()) {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        setCurrentUserId(user?.id ?? null);

        const { data: row } = await supabase
          .from("profiles")
          .select("*, colleges(id, name, short_name), departments(id, name)")
          .eq("username", username)
          .maybeSingle();

        if (row) {
          const [
            { count: followersCount },
            { count: followingCount },
            followCheck,
            { data: postRows },
            reportRes,
          ] = await Promise.all([
            supabase
              .from("follows")
              .select("*", { count: "exact", head: true })
              .eq("following_id", row.id)
              .eq("status", "accepted"),
            supabase
              .from("follows")
              .select("*", { count: "exact", head: true })
              .eq("follower_id", row.id)
              .eq("status", "accepted"),
            user
              ? supabase
                  .from("follows")
                  .select("status")
                  .eq("follower_id", user.id)
                  .eq("following_id", row.id)
                  .maybeSingle()
              : Promise.resolve({ data: null }),
            supabase
              .from("posts")
              .select(
                "id, author_id, college_id, department_id, post_type, content, image_url, is_official, created_at, post_likes(user_id), post_comments(id)"
              )
              .eq("author_id", row.id)
              .order("created_at", { ascending: false }),
            user
              ? supabase
                  .from("post_reports")
                  .select("post_id")
                  .eq("reporter_id", user.id)
              : Promise.resolve({ data: [] }),
          ]);

          const reportedSet = new Set(
            (reportRes.data ?? []).map((r) => r.post_id)
          );

          setFollowStatus(
            (followCheck.data?.status as "pending" | "accepted") ?? "none"
          );
          const mappedProfile = mapDbProfileToUserProfile(
            row as unknown as DbProfileRow,
            {
              followers: followersCount ?? 0,
              following: followingCount ?? 0,
            }
          );
          setProfile(mappedProfile);
          setPosts(
            ((postRows as unknown as DbPostRow[]) ?? []).map((p) => ({
              ...mapDbPostToPost(p, user?.id, reportedSet),
              author: mappedProfile,
            }))
          );
          setLoading(false);
          return;
        }
      }

      const fallback = sampleProfiles.find((p) => p.username === username) ?? null;
      setProfile(fallback ? { ...fallback, isSample: true } : null);
      setLoading(false);
    };

    if (username) load();
  }, [username]);

  if (loading) {
    return (
      <AppShell title="Profile" subtitle="Loading profile...">
        <Card className="p-6 text-sm text-slate-400">Loading...</Card>
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <AppShell title="Profile not found" subtitle="This user may be private or does not exist">
        <EmptyState
          icon={<User className="h-6 w-6" />}
          title="Profile unavailable"
          description="We couldn't find this profile, or its visibility settings restrict access."
          action={<ButtonLink href="/discover">Back to Discover</ButtonLink>}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title={profile.displayName}
      subtitle={`${profile.collegeName} · ${profile.departmentName}`}
    >
      <ProfileView
        profile={profile}
        isOwnProfile={Boolean(currentUserId && currentUserId === profile.id)}
        currentUserId={currentUserId}
        initialFollowStatus={followStatus}
        posts={posts}
        onPostDeleted={(deletedId) =>
          setPosts((prev) =>
            prev ? prev.filter((p) => p.id !== deletedId) : prev
          )
        }
      />
    </AppShell>
  );
}

export default function UserProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#070b16] text-sm text-slate-400">
          Loading profile...
        </div>
      }
    >
      <UserProfileContent />
    </Suspense>
  );
}
