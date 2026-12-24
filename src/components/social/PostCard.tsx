"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Flag,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { Post } from "@/types/domain";
import { sampleColleges, sampleProfiles } from "@/data/sampleData";
import { Avatar, Badge, Card } from "@/components/ui/Primitives";

const postTypeLabels: Record<Post["postType"], string> = {
  update: "Campus Update",
  photo: "Photo",
  achievement: "Achievement",
  talent: "Talent",
  question: "Question",
  official: "Official Notice",
};

export function PostCard({ post }: { post: Post }) {
  const author = post.author ?? sampleProfiles.find((p) => p.id === post.authorId);
  const college = sampleColleges.find((c) => c.id === post.collegeId);
  const [liked, setLiked] = useState(false);
  const [reported, setReported] = useState(false);

  if (!author) return null;

  const displayLikes = post.likesCount + (liked ? 1 : 0);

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
          <p className="mt-1 text-[11px] text-slate-500">
            Sample photo preview (Supabase Storage uploads arrive in Milestone 2)
          </p>
        </div>
      ) : null}

      <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setLiked((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
              liked ? "text-rose-400" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Heart className={`h-4 w-4 ${liked ? "fill-rose-400" : ""}`} />
            <span>{displayLikes}</span>
          </button>

          <Link
            href="/feed"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-200"
            title="Comments will be persisted in Milestone 3"
          >
            <MessageCircle className="h-4 w-4" />
            <span>{post.commentsCount}</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setReported(true)}
          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-amber-300"
        >
          <Flag className="h-3.5 w-3.5" />
          <span>{reported ? "Reported (Prototype)" : "Report"}</span>
        </button>
      </div>
    </Card>
  );
}
