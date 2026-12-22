"use client";

import React, { useMemo, useState } from "react";
import { PenSquare, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PostCard } from "@/components/social/PostCard";
import {
  Button,
  Card,
  EmptyState,
  PrototypeBanner,
} from "@/components/ui/Primitives";
import { currentStudent, samplePosts } from "@/data/sampleData";
import type { Post, PostType } from "@/types/domain";

type FeedTab = "explore" | "following" | "college" | "department" | "communities";

const tabs: { id: FeedTab; label: string }[] = [
  { id: "explore", label: "Explore" },
  { id: "following", label: "Following" },
  { id: "college", label: "My College" },
  { id: "department", label: "My Department" },
  { id: "communities", label: "My Communities" },
];

export default function FeedPage() {
  const [activeTab, setActiveTab] = useState<FeedTab>("explore");
  const [posts, setPosts] = useState<Post[]>(samplePosts);
  const [draftContent, setDraftContent] = useState("");
  const [draftType, setDraftType] = useState<PostType>("update");

  const filteredPosts = useMemo(() => {
    switch (activeTab) {
      case "college":
        return posts.filter((p) => p.collegeId === currentStudent.collegeId);
      case "department":
        return posts.filter((p) => p.departmentId === currentStudent.departmentId);
      case "communities":
        return posts.filter(
          (p) => p.communityId && currentStudent.joinedCommunityIds.includes(p.communityId)
        );
      case "following":
        // Sample following subset for Milestone 1
        return posts.filter((p) => ["usr-1", "usr-2", "usr-4"].includes(p.authorId));
      case "explore":
      default:
        return posts;
    }
  }, [activeTab, posts]);

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftContent.trim()) return;

    const newPost: Post = {
      id: `local-${Date.now()}`,
      authorId: currentStudent.id,
      collegeId: currentStudent.collegeId,
      departmentId: currentStudent.departmentId,
      postType: draftType,
      content: draftContent.trim(),
      createdAt: "Just now (Prototype)",
      likesCount: 0,
      commentsCount: 0,
    };

    setPosts((prev) => [newPost, ...prev]);
    setDraftContent("");
  };

  return (
    <AppShell
      title="Home Feed"
      subtitle={`Updates from ${currentStudent.collegeShortName}, your department, and campus communities`}
    >
      <div className="space-y-6">
        <PrototypeBanner message="Milestone 1 Prototype: Posts created here update local state for preview. Database persistence and photo uploads will be connected in Milestone 2." />

        {/* Prototype Post Composer */}
        <Card className="p-5">
          <form onSubmit={handleCreatePost} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Share with your campus
              </span>
              <select
                aria-label="Post type"
                value={draftType}
                onChange={(e) => setDraftType(e.target.value as PostType)}
                className="rounded-lg border border-slate-700 bg-[#070b16] px-2.5 py-1 text-xs text-slate-200"
              >
                <option value="update">Campus Update</option>
                <option value="achievement">Achievement</option>
                <option value="talent">Talent Showcase</option>
                <option value="question">Question</option>
              </select>
            </div>

            <textarea
              rows={3}
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              placeholder="Ask a course question, share a project milestone, or post a campus update..."
              className="w-full rounded-xl border border-slate-800 bg-[#070b16] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
            />

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Posting as {currentStudent.displayName} ({currentStudent.collegeShortName})
              </span>
              <Button type="submit" disabled={!draftContent.trim()}>
                <PenSquare className="h-4 w-4" />
                Post (Prototype)
              </Button>
            </div>
          </form>
        </Card>

        {/* Feed Tabs */}
        <div
          role="tablist"
          aria-label="Feed filters"
          className="flex flex-wrap gap-2 border-b border-slate-800 pb-3"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                  active
                    ? "border border-indigo-500/40 bg-indigo-600/20 text-indigo-200"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Feed Stream */}
        {filteredPosts.length > 0 ? (
          <div className="space-y-4">
            {filteredPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Sparkles className="h-6 w-6" />}
            title="No posts in this feed yet"
            description="Try switching to Explore or join more communities to see updates here."
            action={
              <Button variant="secondary" onClick={() => setActiveTab("explore")}>
                View Explore Feed
              </Button>
            }
          />
        )}
      </div>
    </AppShell>
  );
}
