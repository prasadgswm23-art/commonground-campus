"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Flag,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { Post } from "@/types/domain";
import { sampleColleges, sampleProfiles } from "@/data/sampleData";
import { Avatar, Badge, Button, Card } from "@/components/ui/Primitives";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { formatRelativeTime, getInitials } from "@/lib/supabase/queries";

const postTypeLabels: Record<Post["postType"], string> = {
  update: "Campus Update",
  photo: "Photo",
  achievement: "Achievement",
  talent: "Talent",
  question: "Question",
  official: "Official Notice",
};

const REPORT_REASONS = [
  "Spam",
  "Vulgar/18+",
  "Harassment",
  "Misinformation",
  "Other",
] as const;

interface PostCommentItem {
  id: string;
  content: string;
  createdAt: string;
  authorName: string;
  authorUsername: string;
  authorAvatarUrl?: string | null;
}

export function PostCard({
  post,
  currentUserId,
  onDeleted,
}: {
  post: Post;
  currentUserId?: string | null;
  onDeleted?: (postId: string) => void;
}) {
  const router = useRouter();
  const author = post.author ?? sampleProfiles.find((p) => p.id === post.authorId);
  const college = sampleColleges.find((c) => c.id === post.collegeId);

  const [liked, setLiked] = useState(Boolean(post.likedByMe));
  const [likeCount, setLikeCount] = useState(post.likesCount);
  const [likeBusy, setLikeBusy] = useState(false);

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [comments, setComments] = useState<PostCommentItem[]>([]);
  const [commentCount, setCommentCount] = useState(post.commentsCount);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentBusy, setCommentBusy] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<(typeof REPORT_REASONS)[number]>("Spam");
  const [reported, setReported] = useState(Boolean(post.reportedByMe));
  const [reportBusy, setReportBusy] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);

  const [actionError, setActionError] = useState<string | null>(null);

  if (!author || isDeleted) return null;

  const isRealPost = !post.isSample && isSupabaseConfigured();
  const isOwnPost = Boolean(isRealPost && currentUserId && currentUserId === post.authorId);

  const handleToggleLike = async () => {
    setActionError(null);
    if (!isRealPost) {
      setLiked((prev) => {
        setLikeCount((c) => (prev ? Math.max(0, c - 1) : c + 1));
        return !prev;
      });
      return;
    }

    if (!currentUserId) {
      router.push("/login");
      return;
    }
    if (likeBusy) return;

    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikeCount((c) => (nextLiked ? c + 1 : Math.max(0, c - 1)));
    setLikeBusy(true);

    try {
      const supabase = createClient();
      if (nextLiked) {
        const { error } = await supabase
          .from("post_likes")
          .insert({ post_id: post.id, user_id: currentUserId });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", post.id)
          .eq("user_id", currentUserId);
        if (error) throw error;
      }
    } catch {
      // Revert optimistic state on error
      setLiked(!nextLiked);
      setLikeCount((c) => (nextLiked ? Math.max(0, c - 1) : c + 1));
      setActionError("Could not update like. Please try again.");
    } finally {
      setLikeBusy(false);
    }
  };

  const loadComments = async () => {
    if (!isRealPost || commentsLoaded) return;
    setCommentsLoading(true);
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from("post_comments")
        .select(
          "id, content, created_at, profiles(username, display_name, full_name, avatar_url)"
        )
        .eq("post_id", post.id)
        .order("created_at", { ascending: true });

      const mapped: PostCommentItem[] = (data ?? []).map((row) => {
        const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
        const name = prof?.display_name || prof?.full_name || prof?.username || "Student";
        return {
          id: row.id,
          content: row.content,
          createdAt: formatRelativeTime(row.created_at),
          authorName: name,
          authorUsername: prof?.username ?? "student",
          authorAvatarUrl: prof?.avatar_url ?? null,
        };
      });
      setComments(mapped);
      setCommentCount(mapped.length);
      setCommentsLoaded(true);
    } finally {
      setCommentsLoading(false);
    }
  };

  const handleToggleComments = () => {
    const nextOpen = !commentsOpen;
    setCommentsOpen(nextOpen);
    if (nextOpen) {
      loadComments();
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentDraft.trim() || commentBusy) return;
    setActionError(null);

    if (!isRealPost) return;
    if (!currentUserId) {
      router.push("/login");
      return;
    }

    setCommentBusy(true);
    try {
      const supabase = createClient();
      const { data: inserted, error } = await supabase
        .from("post_comments")
        .insert({
          post_id: post.id,
          author_id: currentUserId,
          content: commentDraft.trim(),
        })
        .select(
          "id, content, created_at, profiles(username, display_name, full_name, avatar_url)"
        )
        .single();

      if (error) {
        setActionError(error.message);
        return;
      }

      if (inserted) {
        const prof = Array.isArray(inserted.profiles)
          ? inserted.profiles[0]
          : inserted.profiles;
        const name = prof?.display_name || prof?.full_name || prof?.username || "You";
        setComments((prev) => [
          ...prev,
          {
            id: inserted.id,
            content: inserted.content,
            createdAt: "Just now",
            authorName: name,
            authorUsername: prof?.username ?? "student",
            authorAvatarUrl: prof?.avatar_url ?? null,
          },
        ]);
        setCommentCount((c) => c + 1);
        setCommentDraft("");
      }
    } finally {
      setCommentBusy(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reported || reportBusy) return;
    setActionError(null);

    if (!isRealPost) {
      setReported(true);
      setReportOpen(false);
      return;
    }

    if (!currentUserId) {
      router.push("/login");
      return;
    }

    setReportBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("post_reports").insert({
        post_id: post.id,
        reporter_id: currentUserId,
        reason: reportReason,
      });

      if (error && error.code !== "23505") {
        setActionError(error.message);
        return;
      }

      // Trigger optional Discord webhook alert (non-blocking)
      if (!error) {
        fetch("/api/notify-report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: reportReason,
            postContent: post.content,
            postId: post.id,
          }),
        }).catch(() => {});
      }

      setReported(true);
      setReportOpen(false);
    } finally {
      setReportBusy(false);
    }
  };

  const handleDeletePost = async () => {
    if (!isOwnPost || !currentUserId || deleteBusy) return;
    setActionError(null);
    setDeleteBusy(true);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("posts")
        .delete()
        .eq("id", post.id)
        .eq("author_id", currentUserId);

      if (error) {
        setActionError(error.message);
        return;
      }

      if (post.imageUrl) {
        const marker = "/storage/v1/object/public/post-images/";
        const idx = post.imageUrl.indexOf(marker);
        if (idx !== -1) {
          const storagePath = decodeURIComponent(
            post.imageUrl.slice(idx + marker.length).split("?")[0]
          );
          if (storagePath) {
            await supabase.storage.from("post-images").remove([storagePath]);
          }
        }
      }

      setIsDeleted(true);
      onDeleted?.(post.id);
    } catch {
      setActionError("Could not delete post. Please try again.");
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <Card className="p-5 transition-colors hover:border-slate-700/80">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Link href={`/profile/${author.username}`}>
            <Avatar
              initials={author.avatarInitials}
              tone={author.avatarTone}
              src={author.avatarUrl}
              alt={author.displayName}
            />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/profile/${author.username}`}
                className="text-sm font-semibold text-white hover:text-indigo-300"
              >
                {author.displayName}
              </Link>
              {author.isVerifiedFaculty ? (
                <Badge variant="emerald">
                  <ShieldCheck className="h-3 w-3" />
                  Verified Faculty
                </Badge>
              ) : null}
              {post.isOfficial ? (
                <Badge variant="indigo">
                  <Sparkles className="h-3 w-3" />
                  Official Post
                </Badge>
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              <span className="font-medium text-indigo-300">
                {college?.shortName ?? author.collegeShortName}
              </span>{" "}
              · {author.departmentName} · {post.createdAt}
            </p>
          </div>
        </div>

        <Badge variant={post.isOfficial ? "indigo" : "outline"}>
          {postTypeLabels[post.postType]}
        </Badge>
      </div>

      {post.communityName ? (
        <div className="mt-3">
          <span className="text-xs font-medium text-violet-300">
            in {post.communityName}
          </span>
        </div>
      ) : null}

      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
        {post.content}
      </p>

      {post.imageUrl ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-800 bg-[#070b16]">
          <img
            src={post.imageUrl}
            alt="Post attachment"
            className="max-h-[420px] w-full object-cover"
          />
        </div>
      ) : post.imageLabel ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-gradient-to-br from-indigo-950/60 via-[#0e1528] to-violet-950/50 px-6 py-10 text-center">
          <ImageIcon className="mb-2 h-7 w-7 text-indigo-300" />
          <p className="text-xs font-medium text-slate-300">{post.imageLabel}</p>
        </div>
      ) : null}

      {/* Action Bar */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3">
        <div className="flex items-center gap-5">
          <button
            type="button"
            disabled={likeBusy}
            onClick={handleToggleLike}
            className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
              liked ? "text-rose-400" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Heart className={`h-4 w-4 ${liked ? "fill-rose-400" : ""}`} />
            <span>{likeCount}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleComments}
            className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
              commentsOpen ? "text-indigo-300" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <MessageCircle className="h-4 w-4" />
            <span>{commentCount}</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          {isOwnPost ? (
            <button
              type="button"
              onClick={() => {
                setConfirmDeleteOpen((prev) => !prev);
                setReportOpen(false);
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-300"
              aria-label="Delete post"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          ) : null}

          <button
            type="button"
            disabled={reported}
            onClick={() => {
              setReportOpen((prev) => !prev);
              setConfirmDeleteOpen(false);
            }}
            className={`inline-flex items-center gap-1 text-xs ${
              reported
                ? "cursor-default text-amber-300"
                : "text-slate-500 hover:text-amber-300"
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            <span>{reported ? "Reported" : "Report"}</span>
          </button>
        </div>
      </div>

      {actionError ? (
        <p className="mt-2 text-xs text-rose-300">{actionError}</p>
      ) : null}

      {/* Delete Confirmation */}
      {confirmDeleteOpen && isOwnPost ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-950/25 p-3">
          <span className="text-xs font-medium text-rose-200">
            Delete this post? This cannot be undone.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={deleteBusy}
              onClick={() => setConfirmDeleteOpen(false)}
              className="rounded-lg px-2.5 py-1 text-xs text-slate-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleteBusy}
              onClick={handleDeletePost}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-600/30 px-3 py-1 text-xs font-medium text-rose-100 hover:bg-rose-600/40 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {deleteBusy ? "Deleting..." : "Confirm Delete"}
            </button>
          </div>
        </div>
      ) : null}

      {/* Report Reason Drawer */}
      {reportOpen && !reported ? (
        <form
          onSubmit={handleSubmitReport}
          className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-950/20 p-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-amber-200">Reason:</span>
            <select
              aria-label="Report reason"
              value={reportReason}
              onChange={(e) =>
                setReportReason(e.target.value as (typeof REPORT_REASONS)[number])
              }
              className="rounded-lg border border-slate-700 bg-[#070b16] px-2.5 py-1 text-xs text-white"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <Button
              type="submit"
              disabled={reportBusy}
              className="px-3 py-1 text-xs"
            >
              {reportBusy ? "Submitting..." : "Submit Report"}
            </Button>
          </div>
        </form>
      ) : null}

      {/* Comments Section */}
      {commentsOpen ? (
        <div className="mt-4 space-y-3 border-t border-slate-800/80 pt-4">
          {commentsLoading ? (
            <p className="text-xs text-slate-400">Loading comments...</p>
          ) : comments.length > 0 ? (
            <div className="space-y-2.5">
              {comments.map((comment) => (
                <div
                  key={comment.id}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-[#0b1122] p-3"
                >
                  <Avatar
                    initials={getInitials(comment.authorName)}
                    src={comment.authorAvatarUrl}
                    alt={comment.authorName}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/profile/${comment.authorUsername}`}
                        className="truncate text-xs font-semibold text-white hover:text-indigo-300"
                      >
                        {comment.authorName}
                      </Link>
                      <span className="shrink-0 text-[11px] text-slate-500">
                        {comment.createdAt}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-xs text-slate-300">
                      {comment.content}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              No comments yet. Start the conversation below!
            </p>
          )}

          {isRealPost ? (
            currentUserId ? (
              <form onSubmit={handleSubmitComment} className="flex gap-2">
                <input
                  type="text"
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder="Write a comment..."
                  className="flex-1 rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-xs text-white placeholder:text-slate-500"
                />
                <Button
                  type="submit"
                  disabled={commentBusy || !commentDraft.trim()}
                  className="px-3 py-2 text-xs"
                >
                  <Send className="h-3.5 w-3.5" />
                  {commentBusy ? "..." : "Reply"}
                </Button>
              </form>
            ) : (
              <p className="text-xs text-slate-400">
                <Link href="/login" className="font-medium text-indigo-300 hover:underline">
                  Log in
                </Link>{" "}
                to leave a comment.
              </p>
            )
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
