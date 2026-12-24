"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Avatar,
  Badge,
  ButtonLink,
  Card,
  EmptyState,
} from "@/components/ui/Primitives";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  formatRelativeTime,
  mapDbProfileToUserProfile,
  type DbProfileRow,
} from "@/lib/supabase/queries";
import type { UserProfile } from "@/types/domain";

interface ConversationListItem {
  id: string;
  otherUser: UserProfile;
  lastMessage: string;
  updatedAt: string;
  unreadCount: number;
}

export default function MessagesPage() {
  const [loading, setLoading] = useState(() => isSupabaseConfigured());
  const [userId, setUserId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();
    const loadConversations = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const { data: convRows } = await supabase
        .from("conversations")
        .select(
          "id, participant_one, participant_two, updated_at, p1:profiles!conversations_participant_one_fkey(id, username, full_name, display_name, avatar_url, course, academic_year, role, affiliation_status, colleges(id, name, short_name), departments(id, name)), p2:profiles!conversations_participant_two_fkey(id, username, full_name, display_name, avatar_url, course, academic_year, role, affiliation_status, colleges(id, name, short_name), departments(id, name))"
        )
        .or(`participant_one.eq.${user.id},participant_two.eq.${user.id}`)
        .order("updated_at", { ascending: false });

      if (!convRows || convRows.length === 0) {
        setLoading(false);
        return;
      }

      const convIds = convRows.map((c) => c.id);
      const { data: recentMsgs } = await supabase
        .from("messages")
        .select("conversation_id, sender_id, content, is_read, created_at")
        .in("conversation_id", convIds)
        .order("created_at", { ascending: false });

      const lastMsgByConv = new Map<string, { content: string; created_at: string }>();
      const unreadByConv = new Map<string, number>();

      for (const m of recentMsgs ?? []) {
        if (!lastMsgByConv.has(m.conversation_id)) {
          lastMsgByConv.set(m.conversation_id, m);
        }
        if (!m.is_read && m.sender_id !== user.id) {
          unreadByConv.set(
            m.conversation_id,
            (unreadByConv.get(m.conversation_id) ?? 0) + 1
          );
        }
      }

      const mapped: ConversationListItem[] = [];
      for (const row of convRows) {
        const rawP1 = Array.isArray(row.p1) ? row.p1[0] : row.p1;
        const rawP2 = Array.isArray(row.p2) ? row.p2[0] : row.p2;
        const otherRaw = row.participant_one === user.id ? rawP2 : rawP1;
        if (!otherRaw) continue;

        const otherUser = mapDbProfileToUserProfile(otherRaw as unknown as DbProfileRow);
        const lastMsg = lastMsgByConv.get(row.id);

        mapped.push({
          id: row.id,
          otherUser,
          lastMessage: lastMsg?.content ?? "Start a conversation",
          updatedAt: formatRelativeTime(lastMsg?.created_at ?? row.updated_at),
          unreadCount: unreadByConv.get(row.id) ?? 0,
        });
      }

      setConversations(mapped);
      setLoading(false);
    };

    loadConversations();

    const channel = supabase
      .channel("messages-inbox-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () => {
          loadConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  if (loading) {
    return (
      <AppShell title="Messages" subtitle="Loading your conversations...">
        <Card className="p-6 text-sm text-slate-400">Loading messages...</Card>
      </AppShell>
    );
  }

  if (!userId) {
    return (
      <AppShell
        title="Messages"
        subtitle="Direct conversations with classmates and campus members"
      >
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" />}
          title="Sign in to view your messages"
          description="Log in or create a student account to message classmates directly."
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
      title="Messages"
      subtitle="Real-time direct conversations with students across Cupid"
      rightAction={
        <ButtonLink href="/discover" variant="secondary">
          Find People
        </ButtonLink>
      }
    >
      {conversations.length > 0 ? (
        <div className="space-y-3">
          {conversations.map((conv) => (
            <Link
              key={conv.id}
              href={`/messages/${conv.id}`}
              className={`block rounded-2xl border p-4 transition-colors hover:border-indigo-500/40 hover:bg-[#121b33] ${
                conv.unreadCount > 0
                  ? "border-violet-500/40 bg-violet-950/20"
                  : "border-slate-800/80 bg-[#0e1528]/90"
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3.5">
                  <Avatar
                    initials={conv.otherUser.avatarInitials}
                    tone={conv.otherUser.avatarTone}
                    src={conv.otherUser.avatarUrl}
                    alt={conv.otherUser.displayName}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-white">
                        {conv.otherUser.displayName}
                      </p>
                      <Badge variant="indigo">
                        {conv.otherUser.collegeShortName}
                      </Badge>
                      {conv.unreadCount > 0 ? (
                        <Badge variant="violet">
                          {conv.unreadCount} unread
                        </Badge>
                      ) : null}
                    </div>
                    <p
                      className={`mt-0.5 truncate text-xs ${
                        conv.unreadCount > 0
                          ? "font-medium text-slate-200"
                          : "text-slate-400"
                      }`}
                    >
                      {conv.lastMessage}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-xs text-slate-500">
                  {conv.updatedAt}
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" />}
          title="No conversations yet"
          description="Visit Discover People and click Message on any student's profile to start a real-time chat."
          action={<ButtonLink href="/discover">Discover People</ButtonLink>}
        />
      )}
    </AppShell>
  );
}
