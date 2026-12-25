"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ImagePlus, PenSquare, Sparkles, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PostCard } from "@/components/social/PostCard";
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
} from "@/components/ui/Primitives";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  mapDbPostToPost,
  mapDbProfileToUserProfile,
  type DbPostRow,
  type DbProfileRow,
} from "@/lib/supabase/queries";
import type { Post, PostType, UserProfile } from "@/types/domain";

type FeedTab = "explore" | "following" | "college" | "department";

const tabs: { id: FeedTab; label: string }[] = [
  { id: "explore", label: "Explore" },
  { id: "following", label: "Following" },
  { id: "college", label: "My College" },
  { id: "department", label: "My Department" },
];

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export default function FeedPage() {
  const [loading, setLoading] = useState(() => isSupabaseConfigured());
  const [activeTab, setActiveTab] = useState<FeedTab>("explore");
  const [posts, setPosts] = useState<Post[]>([]);
  const [currentProfile, setCurrentProfile] = useState<UserProfile | null>(null);
  const [followingIds, setFollowingIds] = useState<string[]>([]);

  const [draftContent, setDraftContent] = useState("");
  const [draftType, setDraftType] = useState<PostType>("update");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const supabase = createClient();
    const loadFeed = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const [{ data: postRows }, profileRes, followRes, reportRes] = await Promise.all([
        supabase
          .from("posts")
          .select(
            "id, author_id, college_id, department_id, post_type, content, image_url, is_official, created_at, profiles(id, username, full_name, display_name, bio, avatar_url, college_id, department_id, course, academic_year, city, hometown, show_hometown, languages, show_languages, interests, talents, goals, profile_visibility, messaging_permission, role, affiliation_status, colleges(id, name, short_name), departments(id, name)), post_likes(user_id), post_comments(id)"
          )
          .order("created_at", { ascending: false })
          .limit(50),
        user
          ? supabase
              .from("profiles")
              .select("*, colleges(id, name, short_name), departments(id, name)")
              .eq("id", user.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        user
          ? supabase
              .from("follows")
              .select("following_id")
              .eq("follower_id", user.id)
              .eq("status", "accepted")
          : Promise.resolve({ data: [] }),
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

      if (postRows) {
        setPosts(
          (postRows as unknown as DbPostRow[]).map((row) =>
            mapDbPostToPost(row, user?.id, reportedSet)
          )
        );
      }
      if (profileRes.data) {
        setCurrentProfile(
          mapDbProfileToUserProfile(profileRes.data as unknown as DbProfileRow)
        );
      }
      if (followRes.data) {
        setFollowingIds(followRes.data.map((f) => f.following_id));
      }
      setLoading(false);
    };

    loadFeed();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Please select a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Post image must be 5 MB or smaller.");
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    if (draftType === "update") {
      setDraftType("photo");
    }
  };

  const clearSelectedFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProfile) return;
    if (!draftContent.trim() && !selectedFile) return;

    setError(null);
    setPosting(true);

    try {
      const supabase = createClient();
      let uploadedImageUrl: string | null = null;

      if (selectedFile) {
        const ext = selectedFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const filePath = `${currentProfile.id}/post-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("post-images")
          .upload(filePath, selectedFile, {
            upsert: false,
            contentType: selectedFile.type,
          });

        if (uploadError) {
          setError(uploadError.message);
          setPosting(false);
          return;
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from("post-images").getPublicUrl(filePath);
        uploadedImageUrl = publicUrl;
      }

      const { data: inserted, error: insertError } = await supabase
        .from("posts")
        .insert({
          author_id: currentProfile.id,
          college_id: currentProfile.collegeId || null,
          department_id: currentProfile.departmentId || null,
          post_type: draftType,
          content: draftContent.trim(),
          image_url: uploadedImageUrl,
        })
        .select(
          "id, author_id, college_id, department_id, post_type, content, image_url, is_official, created_at"
        )
        .single();

      if (insertError) {
        setError(insertError.message);
        setPosting(false);
        return;
      }

      const createdPost: Post = {
        id: inserted.id,
        authorId: currentProfile.id,
        author: currentProfile,
        collegeId: inserted.college_id ?? currentProfile.collegeId,
        departmentId: inserted.department_id ?? currentProfile.departmentId,
        postType: inserted.post_type as PostType,
        isOfficial: inserted.is_official,
        content: inserted.content,
        imageUrl: inserted.image_url,
        isSample: false,
        createdAt: "Just now",
        likesCount: 0,
        commentsCount: 0,
      };

      setPosts((prev) => [createdPost, ...prev]);
      setDraftContent("");
      setDraftType("update");
      clearSelectedFile();
    } catch {
      setError("Failed to publish post. Please try again.");
    } finally {
      setPosting(false);
    }
  };

  const filteredPosts = useMemo(() => {
    switch (activeTab) {
      case "college":
        if (!currentProfile?.collegeId) return [];
        return posts.filter((p) => p.collegeId === currentProfile.collegeId);
      case "department":
        if (!currentProfile?.departmentId) return [];
        return posts.filter((p) => p.departmentId === currentProfile.departmentId);
      case "following":
        if (!currentProfile) return [];
        return posts.filter(
          (p) =>
            p.authorId === currentProfile.id || followingIds.includes(p.authorId)
        );
      case "explore":
      default:
        return posts;
    }
  }, [activeTab, posts, currentProfile, followingIds]);

  return (
    <AppShell
      title="Home Feed"
      subtitle={
        currentProfile
          ? `Updates from ${currentProfile.collegeShortName}, your department, and fellow students`
          : "Updates from students and verified campuses"
      }
    >
      <div className="space-y-6">
        {/* Real Post Composer */}
        {currentProfile ? (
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
                  <option value="photo">Photo</option>
                  <option value="achievement">Achievement</option>
                  <option value="talent">Talent Showcase</option>
                  <option value="question">Question</option>
                </select>
              </div>

              <textarea
                rows={3}
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                placeholder="Ask a course question, share a project milestone, or post a campus photo..."
                className="w-full rounded-xl border border-slate-800 bg-[#070b16] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
              />

              {previewUrl ? (
                <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#070b16]">
                  <img
                    src={previewUrl}
                    alt="Selected upload preview"
                    className="max-h-64 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearSelectedFile}
                    className="absolute right-2.5 top-2.5 rounded-full bg-black/70 p-1.5 text-white hover:bg-black"
                    aria-label="Remove selected image"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : null}

              {error ? (
                <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-200">
                  {error}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800">
                    <ImagePlus className="h-4 w-4 text-indigo-300" />
                    <span>Add Photo</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                  <span className="text-xs text-slate-500">
                    Posting as {currentProfile.displayName} ({currentProfile.collegeShortName})
                  </span>
                </div>

                <Button
                  type="submit"
                  disabled={posting || (!draftContent.trim() && !selectedFile)}
                >
                  <PenSquare className="h-4 w-4" />
                  {posting ? "Posting..." : "Post"}
                </Button>
              </div>
            </form>
          </Card>
        ) : !loading ? (
          <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Sign in to share updates & photos
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Create a student account or log in to post to your college and followers.
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <ButtonLink href="/login" variant="secondary">
                Log in
              </ButtonLink>
              <ButtonLink href="/signup">Create Account</ButtonLink>
            </div>
          </Card>
        ) : null}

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
        {loading ? (
          <Card className="p-6 text-sm text-slate-400">
            Loading posts from Supabase...
          </Card>
        ) : filteredPosts.length > 0 ? (
          <div className="space-y-4">
            {filteredPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUserId={currentProfile?.id}
                onDeleted={(deletedId) =>
                  setPosts((prev) => prev.filter((p) => p.id !== deletedId))
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Sparkles className="h-6 w-6" />}
            title="No posts in this feed yet"
            description={
              activeTab === "explore"
                ? "Be the first student to share an update or photo with your campus!"
                : "Follow classmates or switch to Explore to see posts from across campuses."
            }
            action={
              activeTab !== "explore" ? (
                <Button variant="secondary" onClick={() => setActiveTab("explore")}>
                  View Explore Feed
                </Button>
              ) : undefined
            }
          />
        )}
      </div>
    </AppShell>
  );
}
