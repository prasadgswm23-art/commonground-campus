"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, MessageSquare, Send } from "lucide-react";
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
import {
  formatRelativeTime,
  mapDbProfileToUserProfile,
  type DbProfileRow,
} from "@/lib/supabase/queries";
import type { UserProfile } from "@/types/domain";

interface ChatMessage {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

function ChatRoomContent() {
  const params = useParams<{ conversationId: string }>();
  const conversationId = params?.conversationId ?? "";

  const [loading, setLoading] = useState(() => isSupabaseConfigured());
  const [userId, setUserId] = useState<string | null>(null);
  const [otherUser, setOtherUser] = useState<UserProfile | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    if (!isSupabaseConfigured() || !conversationId) return;

    const supabase = createClient();
    let isMounted = true;

    const markConversationRead = async (uid: string) => {
      await supabase
        .from("messages")
        .update({ is_read: true })
        .eq("conversation_id", conversationId)
        .neq("sender_id", uid)
        .eq("is_read", false);
      window.dispatchEvent(new Event("cupid:messages-read"));
    };

    const loadChat = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!isMounted) return;
      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const { data: conv } = await supabase
        .from("conversations")
        .select(
          "id, participant_one, participant_two, p1:profiles!conversations_participant_one_fkey(id, username, full_name, display_name, avatar_url, course, academic_year, role, affiliation_status, colleges(id, name, short_name), departments(id, name)), p2:profiles!conversations_participant_two_fkey(id, username, full_name, display_name, avatar_url, course, academic_year, role, affiliation_status, colleges(id, name, short_name), departments(id, name))"
        )
        .eq("id", conversationId)
        .maybeSingle();

      if (!isMounted) return;
      if (!conv) {
        setError("Conversation not found or you do not have access.");
        setLoading(false);
        return;
      }

      const rawP1 = Array.isArray(conv.p1) ? conv.p1[0] : conv.p1;
      const rawP2 = Array.isArray(conv.p2) ? conv.p2[0] : conv.p2;
      const otherRaw = conv.participant_one === user.id ? rawP2 : rawP1;
      if (otherRaw) {
        setOtherUser(mapDbProfileToUserProfile(otherRaw as unknown as DbProfileRow));
      }

      const { data: msgRows } = await supabase
        .from("messages")
        .select("id, sender_id, content, created_at")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

      if (!isMounted) return;
      if (msgRows) {
        setMessages(msgRows);
      }
      await markConversationRead(user.id);
      if (isMounted) setLoading(false);
    };

    loadChat();

    const channel = supabase
      .channel(`chat-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        async (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user && incoming.sender_id !== user.id) {
            await markConversationRead(user.id);
          }
        }
      )
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [conversationId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !draft.trim() || sending) return;

    const text = draft.trim();
    setSending(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data: inserted, error: insertError } = await supabase
        .from("messages")
        .insert({
          conversation_id: conversationId,
          sender_id: userId,
          content: text,
        })
        .select("id, sender_id, content, created_at")
        .single();

      if (insertError) {
        setError(insertError.message);
        return;
      }

      if (inserted) {
        setMessages((prev) =>
          prev.some((m) => m.id === inserted.id) ? prev : [...prev, inserted]
        );
      }
      setDraft("");
    } catch {
      setError("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <AppShell title="Chat" subtitle="Connecting to live messages...">
        <Card className="p-6 text-sm text-slate-400">Loading chat...</Card>
      </AppShell>
    );
  }

  if (!userId) {
    return (
      <AppShell title="Chat" subtitle="Sign in to view this conversation">
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" />}
          title="Sign in required"
          description="You must be signed in to read or send direct messages."
          action={<ButtonLink href="/login">Log in</ButtonLink>}
        />
      </AppShell>
    );
  }

  if (error && !otherUser) {
    return (
      <AppShell title="Chat unavailable" subtitle={error}>
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" />}
          title="Conversation unavailable"
          description={error}
          action={<ButtonLink href="/messages">Back to Messages</ButtonLink>}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title={otherUser ? otherUser.displayName : "Direct Message"}
      subtitle={
        otherUser
          ? `${otherUser.collegeName} · ${otherUser.departmentName}`
          : "Real-time campus chat"
      }
      rightAction={
        <Link
          href="/messages"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          All Messages
        </Link>
      }
    >
      <Card className="mb-4 flex h-[calc(100dvh-16.5rem)] min-h-[360px] flex-col justify-between p-4 sm:p-5 lg:mb-0 lg:h-[560px]">
        {/* Chat Header */}
        {otherUser ? (
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
            <Link
              href={`/profile/${otherUser.username}`}
              className="flex items-center gap-3 hover:opacity-90"
            >
              <Avatar
                initials={otherUser.avatarInitials}
                tone={otherUser.avatarTone}
                src={otherUser.avatarUrl}
                alt={otherUser.displayName}
                size="sm"
              />
              <div>
                <p className="text-sm font-semibold text-white">
                  {otherUser.displayName}
                </p>
                <p className="text-xs text-indigo-300">
                  @{otherUser.username} · {otherUser.collegeShortName}
                </p>
              </div>
            </Link>
            <Badge variant="emerald">Live Realtime</Badge>
          </div>
        ) : null}

        {/* Message List */}
        <div className="my-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <div className="flex h-full items-center justify-center text-center text-xs text-slate-400">
              No messages yet. Say hello to start the conversation!
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.sender_id === userId;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${
                      isMe
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-800 bg-[#0b1122] text-slate-200"
                    }`}
                  >
                    {msg.content}
                  </div>
                  <span className="mt-1 text-[11px] text-slate-500">
                    {formatRelativeTime(msg.created_at)}
                  </span>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <div className="border-t border-slate-800/80 pt-3">
          {error ? (
            <p className="mb-2 text-xs text-rose-300">{error}</p>
          ) : null}
          <form onSubmit={handleSend} className="flex gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
            />
            <Button type="submit" disabled={sending || !draft.trim()}>
              <Send className="h-4 w-4" />
              {sending ? "Sending..." : "Send"}
            </Button>
          </form>
        </div>
      </Card>
    </AppShell>
  );
}

export default function ConversationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#070b16] text-sm text-slate-400">
          Loading chat...
        </div>
      }
    >
      <ChatRoomContent />
    </Suspense>
  );
}
