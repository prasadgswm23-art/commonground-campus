"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Clock, UserMinus, UserPlus, X } from "lucide-react";
import { Avatar, Badge, Button } from "@/components/ui/Primitives";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { getInitials } from "@/lib/supabase/queries";
import type { ProfileVisibility } from "@/types/domain";

export type FollowListTab = "followers" | "following" | "requests";

interface FollowListUser {
  followId: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  collegeShortName: string;
  profileVisibility: ProfileVisibility;
  myFollowStatus: "none" | "pending" | "accepted";
}

export function FollowListModal({
  isOpen,
  initialTab,
  profileId,
  isOwnProfile,
  currentUserId,
  onClose,
  onCountsChanged,
}: {
  isOpen: boolean;
  initialTab: FollowListTab;
  profileId: string;
  isOwnProfile: boolean;
  currentUserId?: string | null;
  onClose: () => void;
  onCountsChanged?: (delta: { followers?: number; following?: number }) => void;
}) {
  const [activeTab, setActiveTab] = useState<FollowListTab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [followers, setFollowers] = useState<FollowListUser[]>([]);
  const [following, setFollowing] = useState<FollowListUser[]>([]);
  const [requests, setRequests] = useState<FollowListUser[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !isSupabaseConfigured()) return;
    const supabase = createClient();
    let isMounted = true;

    const loadLists = async () => {
      setLoading(true);
      try {
        const [{ data: followerRows }, { data: followingRows }, myFollowsRes, pendingRes] =
          await Promise.all([
            supabase
              .from("follows")
              .select(
                "id, follower_id, profiles!follows_follower_id_fkey(id, username, display_name, full_name, avatar_url, profile_visibility, colleges(short_name))"
              )
              .eq("following_id", profileId)
              .eq("status", "accepted"),
            supabase
              .from("follows")
              .select(
                "id, following_id, profiles!follows_following_id_fkey(id, username, display_name, full_name, avatar_url, profile_visibility, colleges(short_name))"
              )
              .eq("follower_id", profileId)
              .eq("status", "accepted"),
            currentUserId
              ? supabase
                  .from("follows")
                  .select("following_id, status")
                  .eq("follower_id", currentUserId)
              : Promise.resolve({ data: [] }),
            isOwnProfile
              ? supabase
                  .from("follows")
                  .select(
                    "id, follower_id, profiles!follows_follower_id_fkey(id, username, display_name, full_name, avatar_url, profile_visibility, colleges(short_name))"
                  )
                  .eq("following_id", profileId)
                  .eq("status", "pending")
              : Promise.resolve({ data: [] }),
          ]);

        if (!isMounted) return;

        const myMap = new Map<string, "pending" | "accepted">();
        for (const f of myFollowsRes.data ?? []) {
          myMap.set(f.following_id, f.status as "pending" | "accepted");
        }

        const mapRow = (
          row: { id: string; profiles: unknown },
          fallbackUserId: string
        ): FollowListUser | null => {
          const p = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
          if (!p || typeof p !== "object") return null;
          const prof = p as {
            id: string;
            username: string;
            display_name?: string;
            full_name?: string;
            avatar_url?: string | null;
            profile_visibility?: ProfileVisibility;
            colleges?: { short_name?: string } | { short_name?: string }[] | null;
          };
          const col = Array.isArray(prof.colleges) ? prof.colleges[0] : prof.colleges;
          const name = prof.display_name || prof.full_name || prof.username;
          const uid = prof.id || fallbackUserId;
          return {
            followId: row.id,
            userId: uid,
            username: prof.username,
            displayName: name,
            avatarUrl: prof.avatar_url ?? null,
            collegeShortName: col?.short_name ?? "Campus",
            profileVisibility: prof.profile_visibility ?? "public",
            myFollowStatus: myMap.get(uid) ?? "none",
          };
        };

        setFollowers(
          (followerRows ?? [])
            .map((r) => mapRow(r, r.follower_id))
            .filter((x): x is FollowListUser => Boolean(x))
        );
        setFollowing(
          (followingRows ?? [])
            .map((r) => mapRow(r, r.following_id))
            .filter((x): x is FollowListUser => Boolean(x))
        );
        setRequests(
          (pendingRes.data ?? [])
            .map((r) => mapRow(r, r.follower_id))
            .filter((x): x is FollowListUser => Boolean(x))
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadLists();
    return () => {
      isMounted = false;
    };
  }, [isOpen, profileId, isOwnProfile, currentUserId]);

  if (!isOpen) return null;

  const handleToggleFollow = async (target: FollowListUser) => {
    if (!currentUserId || busyId) return;
    setBusyId(target.userId);
    try {
      const supabase = createClient();
      if (target.myFollowStatus !== "none") {
        const wasAccepted = target.myFollowStatus === "accepted";
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("following_id", target.userId);

        if (!error) {
          const updateStatus = (list: FollowListUser[]) =>
            list.map((u) =>
              u.userId === target.userId ? { ...u, myFollowStatus: "none" as const } : u
            );
          setFollowers(updateStatus);
          setFollowing(updateStatus);
          if (isOwnProfile && wasAccepted) {
            setFollowing((prev) => prev.filter((u) => u.userId !== target.userId));
            onCountsChanged?.({ following: -1 });
          }
        }
      } else {
        const nextStatus: "pending" | "accepted" =
          target.profileVisibility === "private" ? "pending" : "accepted";
        const { error } = await supabase.from("follows").insert({
          follower_id: currentUserId,
          following_id: target.userId,
          status: nextStatus,
        });
        if (!error) {
          const updateStatus = (list: FollowListUser[]) =>
            list.map((u) =>
              u.userId === target.userId ? { ...u, myFollowStatus: nextStatus } : u
            );
          setFollowers(updateStatus);
          setFollowing(updateStatus);
          if (isOwnProfile && nextStatus === "accepted") {
            onCountsChanged?.({ following: 1 });
          }
        }
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveFollower = async (target: FollowListUser) => {
    if (!isOwnProfile || busyId) return;
    setBusyId(target.followId);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("id", target.followId);
      if (!error) {
        setFollowers((prev) => prev.filter((u) => u.followId !== target.followId));
        onCountsChanged?.({ followers: -1 });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleAcceptRequest = async (reqUser: FollowListUser) => {
    if (!isOwnProfile || busyId) return;
    setBusyId(reqUser.followId);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("follows")
        .update({ status: "accepted" })
        .eq("id", reqUser.followId);
      if (!error) {
        setRequests((prev) => prev.filter((u) => u.followId !== reqUser.followId));
        setFollowers((prev) => [reqUser, ...prev]);
        onCountsChanged?.({ followers: 1 });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeclineRequest = async (reqUser: FollowListUser) => {
    if (!isOwnProfile || busyId) return;
    setBusyId(reqUser.followId);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("id", reqUser.followId);
      if (!error) {
        setRequests((prev) => prev.filter((u) => u.followId !== reqUser.followId));
      }
    } finally {
      setBusyId(null);
    }
  };

  const activeList =
    activeTab === "followers"
      ? followers
      : activeTab === "following"
      ? following
      : requests;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Connections"
    >
      <div className="flex max-h-[82vh] w-full max-w-lg flex-col rounded-2xl border border-slate-800 bg-[#0e1528] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("followers")}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "followers"
                  ? "bg-indigo-600/25 text-indigo-200 border border-indigo-500/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Followers ({followers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("following")}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "following"
                  ? "bg-indigo-600/25 text-indigo-200 border border-indigo-500/40"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Following ({following.length})
            </button>
            {isOwnProfile && requests.length > 0 ? (
              <button
                type="button"
                onClick={() => setActiveTab("requests")}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === "requests"
                    ? "bg-violet-600/25 text-violet-200 border border-violet-500/40"
                    : "text-violet-300 hover:text-white"
                }`}
              >
                Requests ({requests.length})
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* List Body */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {loading ? (
            <p className="py-8 text-center text-xs text-slate-400">Loading...</p>
          ) : activeList.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              {activeTab === "followers"
                ? "No followers yet."
                : activeTab === "following"
                ? "Not following anyone yet."
                : "No pending follow requests."}
            </p>
          ) : (
            activeList.map((person) => (
              <div
                key={person.followId}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#0b1122] p-3"
              >
                <Link
                  href={`/profile/${person.username}`}
                  onClick={onClose}
                  className="flex min-w-0 items-center gap-3"
                >
                  <Avatar
                    initials={getInitials(person.displayName)}
                    src={person.avatarUrl}
                    alt={person.displayName}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-white hover:text-indigo-300">
                        {person.displayName}
                      </p>
                      <Badge variant="indigo">{person.collegeShortName}</Badge>
                    </div>
                    <p className="truncate text-xs text-slate-400">@{person.username}</p>
                  </div>
                </Link>

                <div className="flex shrink-0 items-center gap-2">
                  {activeTab === "requests" ? (
                    <>
                      <Button
                        variant="primary"
                        className="px-2.5 py-1 text-xs"
                        disabled={busyId === person.followId}
                        onClick={() => handleAcceptRequest(person)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Accept
                      </Button>
                      <Button
                        variant="outline"
                        className="px-2.5 py-1 text-xs"
                        disabled={busyId === person.followId}
                        onClick={() => handleDeclineRequest(person)}
                      >
                        Decline
                      </Button>
                    </>
                  ) : (
                    <>
                      {isOwnProfile && activeTab === "followers" ? (
                        <Button
                          variant="outline"
                          className="px-2.5 py-1 text-xs"
                          disabled={busyId === person.followId}
                          onClick={() => handleRemoveFollower(person)}
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                          Remove
                        </Button>
                      ) : null}

                      {currentUserId && currentUserId !== person.userId ? (
                        <Button
                          variant={
                            person.myFollowStatus === "none" ? "primary" : "secondary"
                          }
                          className="px-2.5 py-1 text-xs"
                          disabled={busyId === person.userId}
                          onClick={() => handleToggleFollow(person)}
                        >
                          {person.myFollowStatus === "accepted" ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Following
                            </>
                          ) : person.myFollowStatus === "pending" ? (
                            <>
                              <Clock className="h-3.5 w-3.5" />
                              Requested
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-3.5 w-3.5" />
                              Follow
                            </>
                          )}
                        </Button>
                      ) : null}
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
