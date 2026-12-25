"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ShieldAlert, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/supabase/queries";

const ADMIN_EMAIL = "prasadgswm23@gmail.com";

interface AdminReportItem {
  id: string;
  postId: string;
  reason: string;
  createdAt: string;
  reporterName: string;
  reporterUsername: string;
  authorName: string;
  authorUsername: string;
  postContent: string;
  postImageUrl: string | null;
}

export default function AdminModerationPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(() => isSupabaseConfigured());
  const [authorized, setAuthorized] = useState(false);
  const [reports, setReports] = useState<AdminReportItem[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();

    const loadReports = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || user.email?.toLowerCase() !== ADMIN_EMAIL) {
        router.replace("/feed");
        return;
      }

      setAuthorized(true);

      const { data, error: fetchError } = await supabase
        .from("post_reports")
        .select(
          "id, post_id, reason, created_at, reporter:profiles!post_reports_reporter_id_fkey(display_name, full_name, username), posts(id, content, image_url, profiles(display_name, full_name, username))"
        )
        .order("created_at", { ascending: false });

      if (fetchError) {
        setError(fetchError.message);
        setLoading(false);
        return;
      }

      const mapped: AdminReportItem[] = (data ?? []).map((row) => {
        const rep = Array.isArray(row.reporter) ? row.reporter[0] : row.reporter;
        const post = Array.isArray(row.posts) ? row.posts[0] : row.posts;
        const authorRaw = post?.profiles;
        const author = Array.isArray(authorRaw) ? authorRaw[0] : authorRaw;

        return {
          id: row.id,
          postId: row.post_id,
          reason: row.reason,
          createdAt: formatRelativeTime(row.created_at),
          reporterName:
            rep?.display_name || rep?.full_name || rep?.username || "Student",
          reporterUsername: rep?.username ?? "student",
          authorName:
            author?.display_name ||
            author?.full_name ||
            author?.username ||
            "Unknown Author",
          authorUsername: author?.username ?? "student",
          postContent: post?.content ?? "(Post content unavailable)",
          postImageUrl: post?.image_url ?? null,
        };
      });

      setReports(mapped);
      setLoading(false);
    };

    loadReports();
  }, [router]);

  const handleDeletePost = async (report: AdminReportItem) => {
    setBusyId(report.id);
    setError(null);
    try {
      const supabase = createClient();
      const { error: deleteError } = await supabase
        .from("posts")
        .delete()
        .eq("id", report.postId);

      if (deleteError) {
        setError(deleteError.message);
        return;
      }

      // Cascade deletes all reports for this post in DB; remove them from UI
      setReports((prev) => prev.filter((r) => r.postId !== report.postId));
    } finally {
      setBusyId(null);
    }
  };

  const handleDismissReport = async (report: AdminReportItem) => {
    setBusyId(report.id);
    setError(null);
    try {
      const supabase = createClient();
      const { error: dismissError } = await supabase
        .from("post_reports")
        .delete()
        .eq("id", report.id);

      if (dismissError) {
        setError(dismissError.message);
        return;
      }

      setReports((prev) => prev.filter((r) => r.id !== report.id));
    } finally {
      setBusyId(null);
    }
  };

  if (loading || !authorized) {
    return (
      <AppShell title="Admin Moderation" subtitle="Verifying admin access...">
        <Card className="p-6 text-sm text-slate-400">Checking permissions...</Card>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Admin Moderation"
      subtitle={`Private moderation queue · ${reports.length} pending report${reports.length === 1 ? "" : "s"}`}
    >
      <div className="space-y-5">
        {error ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-200">
            {error}
          </div>
        ) : null}

        {reports.length > 0 ? (
          <div className="space-y-4">
            {reports.map((report) => {
              const isBusy = busyId === report.id;
              return (
                <Card key={report.id} className="space-y-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="amber">{report.reason}</Badge>
                      <span className="text-xs text-slate-400">
                        Reported {report.createdAt} by{" "}
                        <Link
                          href={`/profile/${report.reporterUsername}`}
                          className="font-medium text-indigo-300 hover:underline"
                        >
                          {report.reporterName}
                        </Link>
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">
                      Author:{" "}
                      <Link
                        href={`/profile/${report.authorUsername}`}
                        className="font-medium text-white hover:text-indigo-300"
                      >
                        {report.authorName}
                      </Link>
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0b1122] p-4">
                    <p className="whitespace-pre-wrap text-sm text-slate-200">
                      {report.postContent}
                    </p>
                    {report.postImageUrl ? (
                      <div className="mt-3 overflow-hidden rounded-xl border border-slate-800">
                        <img
                          src={report.postImageUrl}
                          alt="Reported post attachment"
                          className="max-h-72 w-full object-cover"
                        />
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    <Button
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => handleDismissReport(report)}
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      Dismiss Report
                    </Button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeletePost(report)}
                      className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-600/20 px-4 py-2 text-sm font-medium text-rose-200 transition-colors hover:bg-rose-600/30 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      {isBusy ? "Working..." : "Delete Post"}
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={<ShieldAlert className="h-6 w-6" />}
            title="Moderation queue is clear"
            description="No reported posts need review right now."
          />
        )}
      </div>
    </AppShell>
  );
}
