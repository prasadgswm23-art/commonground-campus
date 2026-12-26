"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Building2,
  Calendar,
  Check,
  Clock,
  Edit3,
  Lock,
  MapPin,
  MessageSquare,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import type { Post, UserProfile } from "@/types/domain";
import {
  sampleCommunities,
  sampleEvents,
  samplePosts,
} from "@/data/sampleData";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
} from "@/components/ui/Primitives";
import { PostCard } from "@/components/social/PostCard";
import {
  FollowListModal,
  type FollowListTab,
} from "@/components/social/FollowListModal";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function ProfileView({
  profile,
  isOwnProfile = false,
  currentUserId,
  initialFollowing = false,
  initialFollowStatus,
  posts,
  onPostDeleted,
}: {
  profile: UserProfile;
  isOwnProfile?: boolean;
  currentUserId?: string | null;
  initialFollowing?: boolean;
  initialFollowStatus?: "none" | "pending" | "accepted";
  posts?: Post[];
  onPostDeleted?: (postId: string) => void;
}) {
  const router = useRouter();
  const [followStatus, setFollowStatus] = useState<"none" | "pending" | "accepted">(
    initialFollowStatus ?? (initialFollowing ? "accepted" : "none")
  );
  const [followersCount, setFollowersCount] = useState(profile.followersCount);
  const [followingCount, setFollowingCount] = useState(profile.followingCount);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<FollowListTab>("followers");
  const [followBusy, setFollowBusy] = useState(false);
  const [messageBusy, setMessageBusy] = useState(false);
  const [connectionRequested, setConnectionRequested] = useState(false);

  const userPosts =
    posts !== undefined
      ? posts
      : samplePosts.filter((p) => p.authorId === profile.id);

  const canPersistFollow = Boolean(
    currentUserId && !profile.isSample && isSupabaseConfigured()
  );

  const handleStartMessage = async () => {
    if (!currentUserId) {
      router.push("/login");
      return;
    }
    if (profile.isSample || !isSupabaseConfigured()) {
      router.push("/messages");
      return;
    }

    setMessageBusy(true);
    try {
      const supabase = createClient();
      const [p1, p2] = [currentUserId, profile.id].sort();

      const { data: existing } = await supabase
        .from("conversations")
        .select("id")
        .eq("participant_one", p1)
        .eq("participant_two", p2)
        .maybeSingle();

      if (existing?.id) {
        router.push(`/messages/${existing.id}`);
        return;
      }

      const { data: created, error } = await supabase
        .from("conversations")
        .insert({ participant_one: p1, participant_two: p2 })
        .select("id")
        .single();

      if (!error && created?.id) {
        router.push(`/messages/${created.id}`);
        return;
      }

      const { data: retry } = await supabase
        .from("conversations")
        .select("id")
        .eq("participant_one", p1)
        .eq("participant_two", p2)
        .maybeSingle();

      if (retry?.id) {
        router.push(`/messages/${retry.id}`);
      }
    } finally {
      setMessageBusy(false);
    }
  };

  const handleToggleFollow = async () => {
    if (!canPersistFollow || !currentUserId) {
      setFollowStatus((prev) => (prev === "none" ? "accepted" : "none"));
      return;
    }
    setFollowBusy(true);
    try {
      const supabase = createClient();
      if (followStatus !== "none") {
        const wasAccepted = followStatus === "accepted";
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", currentUserId)
          .eq("following_id", profile.id);
        if (!error) {
          setFollowStatus("none");
          if (wasAccepted) setFollowersCount((c) => Math.max(0, c - 1));
        }
      } else {
        const nextStatus =
          profile.profileVisibility === "private" ? "pending" : "accepted";
        const { error } = await supabase.from("follows").insert({
          follower_id: currentUserId,
          following_id: profile.id,
          status: nextStatus,
        });
        if (!error) {
          setFollowStatus(nextStatus);
          if (nextStatus === "accepted") setFollowersCount((c) => c + 1);
        }
      }
    } finally {
      setFollowBusy(false);
    }
  };

  const joinedCommunities = sampleCommunities.filter((c) =>
    profile.joinedCommunityIds.includes(c.id)
  );
  const attendingEvents = sampleEvents.filter((e) =>
    profile.attendingEventIds.includes(e.id)
  );

  return (
    <div className="space-y-6">
      {/* Cover & Identity Card */}
      <Card className="overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-indigo-900/70 via-violet-900/60 to-slate-900 sm:h-40" />
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <Avatar
                initials={profile.avatarInitials}
                tone={profile.avatarTone}
                src={profile.avatarUrl}
                alt={profile.displayName}
                size="xl"
              />
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-white sm:text-2xl">
                    {profile.displayName}
                  </h2>
                  {profile.isVerifiedFaculty ? (
                    <Badge variant="emerald">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified Faculty
                    </Badge>
                  ) : (
                    <Badge variant="indigo">{profile.affiliationStatus}</Badge>
                  )}
                </div>
                <p className="text-sm text-slate-400">@{profile.username}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isOwnProfile ? (
                <>
                  <ButtonLink href="/profile/edit" variant="primary">
                    <Edit3 className="h-4 w-4" />
                    Edit Profile
                  </ButtonLink>
                  <ButtonLink href="/settings" variant="secondary">
                    Privacy & Settings
                  </ButtonLink>
                </>
              ) : (
                <>
                  <Button
                    variant={followStatus === "none" ? "primary" : "secondary"}
                    disabled={followBusy}
                    onClick={handleToggleFollow}
                  >
                    {followStatus === "accepted" ? (
                      <>
                        <Check className="h-4 w-4" />
                        Following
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
                  <Button
                    variant="outline"
                    onClick={() => setConnectionRequested((prev) => !prev)}
                  >
                    {connectionRequested ? "Request Sent (Prototype)" : "Connect"}
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={messageBusy || profile.messagingPermission === "none"}
                    onClick={handleStartMessage}
                    title={
                      profile.messagingPermission === "none"
                        ? "This user has disabled direct messages"
                        : "Send a direct message"
                    }
                  >
                    <MessageSquare className="h-4 w-4" />
                    {messageBusy ? "Opening..." : "Message"}
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Prominent College Identity */}
          <div className="mt-5 rounded-xl border border-indigo-500/25 bg-indigo-950/35 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-5 w-5 text-indigo-300" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    {profile.collegeName}
                  </p>
                  <p className="text-xs text-indigo-200">
                    {profile.departmentName} · {profile.course} · {profile.academicYear}
                  </p>
                </div>
              </div>
              <Badge variant="outline" className="text-[11px]">
                <Lock className="h-3 w-3" />
                Visibility: {profile.profileVisibility}
              </Badge>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-200">{profile.bio}</p>

          {/* Location & Optional Public Info */}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-slate-500" />
              {profile.city}
            </span>
            {profile.showHometown && profile.hometown ? (
              <span>Hometown: {profile.hometown}</span>
            ) : null}
            {profile.showLanguages && profile.languages.length > 0 ? (
              <span>Languages: {profile.languages.join(", ")}</span>
            ) : null}
          </div>

          {/* Social Counts */}
          <div className="mt-5 flex flex-wrap gap-6 border-t border-slate-800/80 pt-4 text-sm">
            <button
              type="button"
              onClick={() => {
                if (profile.isSample) return;
                setModalTab("followers");
                setModalOpen(true);
              }}
              className="text-left transition-colors hover:text-indigo-300"
            >
              <span className="font-semibold text-white">{followersCount}</span>{" "}
              <span className="text-slate-400">Followers</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (profile.isSample) return;
                setModalTab("following");
                setModalOpen(true);
              }}
              className="text-left transition-colors hover:text-indigo-300"
            >
              <span className="font-semibold text-white">{followingCount}</span>{" "}
              <span className="text-slate-400">Following</span>
            </button>
            <div>
              <span className="font-semibold text-white">{joinedCommunities.length}</span>{" "}
              <span className="text-slate-400">Communities</span>
            </div>
            <div>
              <span className="font-semibold text-white">{attendingEvents.length}</span>{" "}
              <span className="text-slate-400">Events</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Talents, Interests & Goals */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-white">Talents & Skills</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {profile.talents.map((t) => (
              <Badge key={t} variant="violet">
                {t}
              </Badge>
            ))}
          </div>

          <h3 className="mt-5 text-sm font-semibold text-white">Interests & Hobbies</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {profile.interests.map((i) => (
              <Badge key={i} variant="outline">
                {i}
              </Badge>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-white">Shared Goals</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            {profile.goals.map((goal) => (
              <li key={goal} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-indigo-400" />
                <span>{goal}</span>
              </li>
            ))}
          </ul>

          {profile.achievements.length > 0 ? (
            <>
              <h3 className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-white">
                <Award className="h-4 w-4 text-amber-400" />
                Projects & Achievements
              </h3>
              <div className="mt-3 space-y-2.5">
                {profile.achievements.map((ach) => (
                  <div
                    key={ach.title}
                    className="rounded-xl border border-slate-800 bg-[#0b1122] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-white">{ach.title}</p>
                      <span className="text-[11px] text-slate-400">{ach.year}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{ach.description}</p>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </Card>
      </div>

      {/* Communities & Events */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Users className="h-4 w-4 text-indigo-300" />
              Communities Joined
            </h3>
            <Link href="/communities" className="text-xs text-indigo-300 hover:text-indigo-200">
              Browse
            </Link>
          </div>
          <div className="mt-3 space-y-2">
            {joinedCommunities.map((comm) => (
              <Link
                key={comm.id}
                href={`/communities/${comm.slug}`}
                className="block rounded-xl border border-slate-800 bg-[#0b1122] px-3.5 py-2.5 hover:border-indigo-500/40"
              >
                <p className="text-sm font-medium text-white">{comm.name}</p>
                <p className="text-xs text-slate-400">
                  {comm.category} · {comm.memberCount} members
                </p>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Calendar className="h-4 w-4 text-violet-300" />
              Events Participated In
            </h3>
            <Link href="/events" className="text-xs text-indigo-300 hover:text-indigo-200">
              All Events
            </Link>
          </div>
          <div className="mt-3 space-y-2">
            {attendingEvents.length > 0 ? (
              attendingEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="rounded-xl border border-slate-800 bg-[#0b1122] px-3.5 py-2.5"
                >
                  <p className="text-sm font-medium text-white">{evt.title}</p>
                  <p className="text-xs text-slate-400">
                    {evt.dateLabel} · {evt.venue}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400">No upcoming events listed yet.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Posts */}
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-white">Recent Posts</h3>
        {userPosts.length > 0 ? (
          userPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={currentUserId}
              onDeleted={onPostDeleted}
            />
          ))
        ) : (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No posts yet"
            description="Posts shared by this member will appear here."
          />
        )}
      </div>
      {modalOpen ? (
        <FollowListModal
          key={modalTab}
          isOpen={modalOpen}
          initialTab={modalTab}
          profileId={profile.id}
          isOwnProfile={isOwnProfile}
          currentUserId={currentUserId}
          onClose={() => setModalOpen(false)}
          onCountsChanged={(delta) => {
            if (delta.followers) {
              setFollowersCount((c) => Math.max(0, c + delta.followers!));
            }
            if (delta.following) {
              setFollowingCount((c) => Math.max(0, c + delta.following!));
            }
          }}
        />
      ) : null}
    </div>
  );
}
