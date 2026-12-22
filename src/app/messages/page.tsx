"use client";

import React, { useState } from "react";
import { Send } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Avatar, Badge, Button, Card, PrototypeBanner } from "@/components/ui/Primitives";
import { sampleMessageThreads } from "@/data/sampleData";

export default function MessagesPage() {
  const [threads, setThreads] = useState(sampleMessageThreads);
  const [activeId, setActiveId] = useState(sampleMessageThreads[0].id);
  const [draft, setDraft] = useState("");

  const activeThread = threads.find((t) => t.id === activeId) ?? threads[0];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;

    setThreads((prev) =>
      prev.map((thread) =>
        thread.id === activeThread.id
          ? {
              ...thread,
              lastMessage: draft.trim(),
              timeAgo: "Just now",
              messages: [
                ...thread.messages,
                {
                  id: `local-${Date.now()}`,
                  sender: "me",
                  text: draft.trim(),
                  time: "Just now",
                },
              ],
            }
          : thread
      )
    );
    setDraft("");
  };

  return (
    <AppShell
      title="Messages"
      subtitle="Direct conversations respecting each member's messaging permissions"
    >
      <div className="space-y-5">
        <PrototypeBanner message="Prototype View: Sample conversations only. Real-time messaging and permission enforcement arrive in Milestone 3." />

        <div className="grid gap-5 lg:grid-cols-3">
          {/* Thread List */}
          <Card className="p-3 lg:col-span-1">
            <h2 className="px-2 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Conversations
            </h2>
            <div className="space-y-1.5">
              {threads.map((thread) => {
                const selected = thread.id === activeThread.id;
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => setActiveId(thread.id)}
                    className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition-colors ${
                      selected
                        ? "border border-indigo-500/30 bg-indigo-600/15"
                        : "hover:bg-slate-800/60"
                    }`}
                  >
                    <Avatar initials={thread.participantInitials} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium text-white">
                          {thread.participantName}
                        </p>
                        <span className="text-[11px] text-slate-500">{thread.timeAgo}</span>
                      </div>
                      <p className="truncate text-xs text-slate-400">{thread.lastMessage}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Active Conversation */}
          <Card className="flex min-h-[420px] flex-col justify-between p-5 lg:col-span-2">
            <div>
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {activeThread.participantName}
                  </h3>
                  <p className="text-xs text-indigo-300">{activeThread.participantCollege}</p>
                </div>
                <Badge variant="outline">Prototype Chat</Badge>
              </div>

              <div className="mt-4 space-y-3">
                {activeThread.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === "me" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                        msg.sender === "me"
                          ? "bg-indigo-600 text-white"
                          : "border border-slate-800 bg-[#0b1122] text-slate-200"
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="mt-1 text-[11px] text-slate-500">{msg.time}</span>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleSend} className="mt-5 flex gap-2 border-t border-slate-800/80 pt-4">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message (local prototype)..."
                className="flex-1 rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2 text-sm text-white placeholder:text-slate-500"
              />
              <Button type="submit" disabled={!draft.trim()}>
                <Send className="h-4 w-4" />
                Send
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
