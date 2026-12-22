"use client";

import React, { useEffect, useState } from "react";
import { User } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ProfileView } from "@/components/social/ProfileView";
import { ButtonLink, Card, EmptyState } from "@/components/ui/Primitives";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  mapDbProfileToUserProfile,
  type DbProfileRow,
} from "@/lib/supabase/queries";
import type { UserProfile } from "@/types/domain";

export default function MyProfilePage() {
  const [loading, setLoading] = useState(() => isSupabaseConfigured());
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    const supabase = createClient();
    const loadProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const [{ data: row }, { count: followersCount }, { count: followingCount }] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("*, colleges(id, name, short_name), departments(id, name)")
            .eq("id", user.id)
            .maybeSingle(),
          supabase
            .from("follows")
            .select("*", { count: "exact", head: true })
            .eq("following_id", user.id)
            .eq("status", "accepted"),
          supabase
            .from("follows")
            .select("*", { count: "exact", head: true })
            .eq("follower_id", user.id)
            .eq("status", "accepted"),
        ]);

      if (row) {
        setProfile(
          mapDbProfileToUserProfile(row as unknown as DbProfileRow, {
            followers: followersCount ?? 0,
            following: followingCount ?? 0,
          })
        );
      }
      setLoading(false);
    };

    loadProfile();
  }, []);

  if (loading) {
    return (
      <AppShell title="My Profile" subtitle="Loading your campus profile...">
        <Card className="p-6 text-sm text-slate-400">Loading profile...</Card>
      </AppShell>
    );
  }

  if (!userId || !profile) {
    return (
      <AppShell
        title="My Profile"
        subtitle="Sign in to view and customize your persistent campus profile"
      >
        <EmptyState
          icon={<User className="h-6 w-6" />}
          title="You are not signed in"
          description="Log in or create a student account to set up your college, department, course, and profile photo."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink href="/login">Log in</ButtonLink>
              <ButtonLink href="/signup" variant="secondary">
                Create Account
              </ButtonLink>
            </div>
          }
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="My Profile"
      subtitle={`${profile.collegeName} · ${profile.departmentName}`}
    >
      <ProfileView profile={profile} isOwnProfile currentUserId={userId} />
    </AppShell>
  );
}
