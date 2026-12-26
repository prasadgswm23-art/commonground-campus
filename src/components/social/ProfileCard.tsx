"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, MapPin, ShieldCheck, UserPlus, Check, Clock } from "lucide-react";
import type { UserProfile } from "@/types/domain";
import { Avatar, Badge, Button, Card } from "@/components/ui/Primitives";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function ProfileCard({
  profile,
  currentUserId,
  initialFollowing = false,
  initialFollowStatus,
}: {
  profile: UserProfile;
  currentUserId?: string | null;
  initialFollowing?: boolean;
  initialFollowStatus?: "none" | "pending" | "accepted";
}) {
  const [followStatus, setFollowStatus] = useState<"none" | "pending" | "accepted">(
    initialFollowStatus ?? (initialFollowing ? "accepted" : "none")
  );
  const [busy, setBusy] = useState(false);

  const isOwnCard = Boolean(currentUserId && currentUserId === profile.id);
  const canPersistFollow = Boolean(
    currentUserId && !profile.isSample && isSupabaseConfigured()
  );

  const handleToggleFollow = async () => {
    if (!canPersistFollow || !currentUserId) {
      setFollowStatus((prev) => (prev === "none" ? "accepted" : "none"));
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      if (followStatus !== "none") {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("following_id", profile.id);
        if (!error) setFollowStatus("none");
      } else {
        const nextStatus =
          profile.profileVisibility === "private" ? "pending" : "accepted";
        const { error } = await supabase.from("follows").insert({
          follower_id: currentUserId,
          following_id: profile.id,
          status: nextStatus,
        });
        if (!error) setFollowStatus(nextStatus);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="flex flex-col justify-between p-5 transition-colors hover:border-indigo-500/40">
      <div>
        <div className="flex items-start justify-between gap-3">
          <Link href={`/profile/${profile.username}`} className="flex items-center gap-3">
            <Avatar
              initials={profile.avatarInitials}
              tone={profile.avatarTone}
              src={profile.avatarUrl}
              alt={profile.displayName}
              size="lg"
            />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="text-base font-semibold text-white hover:text-indigo-300">
                  {profile.displayName}
                </h3>
                {profile.isVerifiedFaculty ? (
                  <ShieldCheck
                    className="h-4 w-4 text-emerald-400"
                    aria-label="Verified Faculty"
                  />
                ) : null}
              </div>
              <p className="text-xs text-slate-400">@{profile.username}</p>
            </div>
          </Link>

          <Badge
            variant={
              profile.role === "faculty"
                ? "emerald"
                : profile.role === "college_admin"
                ? "amber"
                : "indigo"
            }
          >
            {profile.affiliationStatus}
          </Badge>
        </div>

        {/* Prominent College Identity */}
        <div className="mt-4 rounded-xl border border-indigo-500/20 bg-indigo-950/30 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
            <span className="truncate">{profile.collegeName}</span>
          </div>
          <p className="mt-1 text-xs text-slate-300">
            {profile.departmentName} · {profile.course} · {profile.academicYear}
          </p>
        </div>

        <p className="mt-3 line-clamp-2 text-sm text-slate-300">{profile.bio}</p>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-500" />
            {profile.city}
          </span>
          {profile.showHometown && profile.hometown ? (
            <span>· Hometown: {profile.hometown}</span>
          ) : null}
        </div>

        {/* Talents & Interests */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {profile.talents.slice(0, 2).map((talent) => (
            <Badge key={talent} variant="violet">
              {talent}
            </Badge>
          ))}
          {profile.interests.slice(0, 2).map((interest) => (
            <Badge key={interest} variant="outline">
              {interest}
            </Badge>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2 border-t border-slate-800/80 pt-4">
        {!isOwnCard ? (
          <Button
            variant={followStatus === "none" ? "primary" : "secondary"}
            className="flex-1"
            disabled={busy}
            onClick={handleToggleFollow}
          >
            {followStatus === "accepted" ? (
              <>
                <Check className="h-4 w-4" />
                {canPersistFollow ? "Following" : "Following (Prototype)"}
              </>
            ) : followStatus === "pending" ? (
              <>
                <Clock className="h-4 w-4" />
                Requested
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                Follow
              </>
            )}
          </Button>
        ) : null}
        <Link
          href={`/profile/${profile.username}`}
          className="rounded-xl border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          View Profile
        </Link>
      </div>
    </Card>
  );
}
