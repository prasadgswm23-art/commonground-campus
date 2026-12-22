"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";
import { Button, ButtonLink, Card } from "@/components/ui/Primitives";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { DbCollege } from "@/lib/supabase/queries";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [colleges, setColleges] = useState<DbCollege[]>([]);
  const [collegeId, setCollegeId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase
      .from("colleges")
      .select("id, slug, name, short_name, city, state, description, is_verified")
      .order("name")
      .then(({ data }) => {
        if (data && data.length > 0) {
          setColleges(data);
          setCollegeId(data[0].id);
        }
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError(
        "Supabase environment variables are missing. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and restart the dev server."
      );
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            college_id: collegeId || null,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.push("/profile/edit");
        router.refresh();
      } else {
        setNeedsEmailConfirm(true);
      }
    } catch {
      setError("Unable to create account right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#070b16] px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {siteConfig.name}
        </Link>

        <Card className="p-6 sm:p-8">
          <div className="mb-6">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white">
              {siteConfig.shortName}
            </div>
            <h1 className="text-2xl font-semibold text-white">Create your account</h1>
            <p className="mt-1 text-sm text-slate-400">
              Start with your college identity. Optional profile details can be added later.
            </p>
          </div>

          {needsEmailConfirm ? (
            <div className="space-y-4 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-4 text-sm text-emerald-200">
              <p className="font-semibold">Check your email to confirm your account</p>
              <p className="text-xs text-emerald-100/80">
                We sent a confirmation link to <strong>{email}</strong>. Once confirmed,
                sign in to complete your department, course, and profile photo.
              </p>
              <ButtonLink href="/login" variant="secondary" className="w-full">
                Go to Sign In
              </ButtonLink>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="signup-name" className="block text-xs font-medium text-slate-300">
                  Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Kulkarni"
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-medium text-slate-300">
                  Email Address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="signup-password" className="block text-xs font-medium text-slate-300">
                  Password (min 6 characters)
                </label>
                <input
                  id="signup-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="signup-college" className="block text-xs font-medium text-slate-300">
                  College / University
                </label>
                <select
                  id="signup-college"
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2.5 text-sm text-white"
                >
                  {colleges.length > 0 ? (
                    colleges.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.city})
                      </option>
                    ))
                  ) : (
                    <option value="">Run SQL migration to load colleges</option>
                  )}
                </select>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-slate-800 bg-[#0b1122] p-3 text-xs text-slate-400">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  New accounts start with standard Student / Member permissions enforced by
                  PostgreSQL. Faculty and College Admin roles require backend verification.
                </span>
              </div>

              {error ? (
                <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-200">
                  {error}
                </div>
              ) : null}

              <Button type="submit" disabled={loading} className="w-full py-2.5">
                {loading ? "Creating account..." : "Create Account"}
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-slate-400">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-indigo-300 hover:text-indigo-200">
              Log in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
