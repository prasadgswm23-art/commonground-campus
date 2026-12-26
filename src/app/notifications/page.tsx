"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck, UserPlus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  Card,
  EmptyState,
} from "@/components/ui/Primitives";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { formatRelativeTime, getInitials } from "@/lib/supabase/queries";

interface FollowRequestItem {
  followId: string;
  followerId: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  collegeShortName: string;
  createdAt: string;
}

interface NotificationRowItem {
  id: string;
  type: "follow" | "follow_request" | "follow_accept" | "like" | "comment";
  message: string;
  isRead: boolean;
  createdAt: string;
  actorName: string;
  actorUsername: string;
  actorAvatarUrl?: string | null;
}

export default function NotificationsPage() {
  const [loading, setLoading] = useState(() => isSupabaseConfigured());
  const [userId, setUserId] = useState<string | null>(null);
  const [requests, setRequests] = useState<FollowRequestItem[]>([]);
  const [items, setItems] = useState<NotificationRowItem[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    let isMounted = true;

    const loadAll = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted) return;
      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const [{ data: pendingRows }, { data: notifRows }] = await Promise.all([
        supabase
          .from("follows")
          .select(
            "id, follower_id, created_at, profiles!follows_follower_id_fkey(username, display_name, full_name, avatar_url, colleges(short_name))"
          )
          .eq("following_id", user.id)
          .eq("status", "pending")
          .order("created_at", { ascending: false }),
        supabase
          .from("notifications")
          .select(
            "id, type, message, is_read, created_at, actor:profiles!notifications_actor_id_fkey(username, display_name, full_name, avatar_url)"
          )
          .eq("recipient_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

      if (!isMounted) return;

      const mappedReqs: FollowRequestItem[] = (pendingRows ?? []).map((r) => {
        const p = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
        const col = Array.isArray(p?.colleges) ? p.colleges[0] : p?.colleges;
        const name = p?.display_name || p?.full_name || p?.username || "Student";
        return {
          followId: r.id,
          followerId: r.follower_id,
          username: p?.username ?? "student",
          displayName: name,
          avatarUrl: p?.avatar_url ?? null,
          collegeShortName: col?.short_name ?? "Campus",
          createdAt: formatRelativeTime(r.created_at),
        };
      });

      const mappedNotifs: NotificationRowItem[] = (notifRows ?? []).map((n) => {
        const actor = Array.isArray(n.actor) ? n.actor[0] : n.actor;
        const actorName =
          actor?.display_name || actor?.full_name || actor?.username || "Someone";
        return {
          id: n.id,
          type: n.type as NotificationRowItem["type"],
          message: n.message,
          isRead: n.is_read,
          createdAt: formatRelativeTime(n.created_at),
          actorName,
          actorUsername: actor?.username ?? "student",
          actorAvatarUrl: actor?.avatar_url ?? null,
        };
      });

      setRequests(mappedReqs);
      setItems(mappedNotifs);
      setLoading(false);
    };

    loadAll();
    return () => {
      isMounted = false;
    };
  }, []);

  const markAllRead = async () => {
    if (!userId) return;
    const supabase = createClient();
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("recipient_id", userId)
      .eq("is_read", false);

    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    window.dispatchEvent(new Event("cupid:notifications-read"));
  };

  const handleAcceptRequest = async (req: FollowRequestItem) => {
    setBusyId(req.followId);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("follows")
        .update({ status: "accepted" })
        .eq("id", req.followId);
      if (!error) {
        setRequests((prev) => prev.filter((r) => r.followId !== req.followId));
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeclineRequest = async (req: FollowRequestItem) => {
    setBusyId(req.followId);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("follows")
        .delete()
        .eq("id", req.followId);
      if (!error) {
        setRequests((prev) => prev.filter((r) => r.followId !== req.followId));
      }
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <AppShell title="Notifications" subtitle="Loading your activity...">
        <Card className="p-6 text-sm text-slate-400">Loading notifications...</Card>
      </AppShell>
    );
  }

  if (!userId) {
    return (
      <AppShell
        title="Notifications"
        subtitle="Follows, requests, likes, and comments"
      >
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="Sign in to view notifications"
          description="Log in or create a student account to see new followers, likes, and comments."
          action={<ButtonLink href="/login">Log in</ButtonLink>}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Notifications"
      subtitle="Follow requests, new followers, likes, and comments"
      rightAction={
        items.some((i) => !i.isRead) ? (
          <Button variant="outline" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-6">
        {/* Pending Follow Requests */}
        {requests.length > 0 ? (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <UserPlus className="h-4 w-4 text-violet-300" />
              Follow Requests ({requests.length})
            </h2>
            <div className="space-y-2.5">
              {requests.map((req) => (
                <Card
                  key={req.followId}
                  className="flex flex-wrap items-center justify-between gap-3 border-violet-500/30 bg-violet-950/15 p-4"
                >
                  <Link
                    href={`/profile/${req.username}`}
                    className="flex min-w-0 items-center gap-3"
                  >
                    <Avatar
                      initials={getInitials(req.displayName)}
                      src={req.avatarUrl}
                      alt={req.displayName}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-white">
                          {req.displayName}
                        </p>
                        <Badge variant="indigo">{req.collegeShortName}</Badge>
                      </div>
                      <p className="text-xs text-slate-400">
                        @{req.username} · {req.createdAt}
                      </p>
                    </div>
                  </Link>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      className="px-3 py-1.5 text-xs"
                      disabled={busyId === req.followId}
                      onClick={() => handleAcceptRequest(req)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Accept
                    </Button>
                    <Button
                      variant="outline"
                      className="px-3 py-1.5 text-xs"
                      disabled={busyId === req.followId}
                      onClick={() => handleDeclineRequest(req)}
                    >
                      Decline
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        ) : null}

        {/* Activity Feed */}
        {items.length > 0 ? (
          <div className="space-y-3">
            {items.map((item) => (
              <Card
                key={item.id}
                className={`flex items-center justify-between gap-4 p-4 ${
                  !item.isRead ? "border-indigo-500/40 bg-indigo-950/20" : ""
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar
                    initials={getInitials(item.actorName)}
                    src={item.actorAvatarUrl}
                    alt={item.actorName}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-sm text-slate-200">
                      <Link
                        href={`/profile/${item.actorUsername}`}
                        className="font-semibold text-white hover:text-indigo-300"
                      >
                        {item.actorName}
                      </Link>{" "}
                      {item.message}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{item.createdAt}</p>
                  </div>
                </div>
                {!item.isRead ? <Badge variant="indigo">New</Badge> : null}
              </Card>
            ))}
          </div>
        ) : requests.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-6 w-6" />}
            title="You're all caught up"
            description="New followers, follow requests, likes, and comments will show up here."
          />
        ) : null}
      </div>
    </AppShell>
  );
}
