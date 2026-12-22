"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, Save } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Avatar, Button, ButtonLink, Card } from "@/components/ui/Primitives";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { getInitials, type DbCollege, type DbDepartment } from "@/lib/supabase/queries";
import type { MessagingPermission, ProfileVisibility } from "@/types/domain";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

const ACADEMIC_YEARS = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year",
  "Postgraduate",
];

function splitCommaList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function EditProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(() => isSupabaseConfigured());
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(() =>
    isSupabaseConfigured() ? null : "Supabase is not configured in .env.local."
  );
  const [success, setSuccess] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const [colleges, setColleges] = useState<DbCollege[]>([]);
  const [departments, setDepartments] = useState<DbDepartment[]>([]);

  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [collegeId, setCollegeId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [course, setCourse] = useState("");
  const [academicYear, setAcademicYear] = useState("1st Year");
  const [city, setCity] = useState("");
  const [hometown, setHometown] = useState("");
  const [showHometown, setShowHometown] = useState(false);
  const [languagesText, setLanguagesText] = useState("");
  const [showLanguages, setShowLanguages] = useState(false);
  const [interestsText, setInterestsText] = useState("");
  const [talentsText, setTalentsText] = useState("");
  const [goalsText, setGoalsText] = useState("");
  const [visibility, setVisibility] = useState<ProfileVisibility>("public");
  const [messaging, setMessaging] = useState<MessagingPermission>("everyone");

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    const supabase = createClient();
    const loadData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const [{ data: collegeRows }, { data: deptRows }, { data: profile }] =
        await Promise.all([
          supabase.from("colleges").select("*").order("name"),
          supabase.from("departments").select("*").order("name"),
          supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        ]);

      if (collegeRows) setColleges(collegeRows);
      if (deptRows) setDepartments(deptRows);

      if (profile) {
        setUsername(profile.username ?? "");
        setFullName(profile.full_name ?? "");
        setDisplayName(profile.display_name ?? "");
        setBio(profile.bio ?? "");
        setAvatarUrl(profile.avatar_url ?? null);
        setCollegeId(profile.college_id ?? collegeRows?.[0]?.id ?? "");
        setDepartmentId(profile.department_id ?? "");
        setCourse(profile.course ?? "");
        setAcademicYear(profile.academic_year ?? "1st Year");
        setCity(profile.city ?? "");
        setHometown(profile.hometown ?? "");
        setShowHometown(Boolean(profile.show_hometown));
        setLanguagesText((profile.languages ?? []).join(", "));
        setShowLanguages(Boolean(profile.show_languages));
        setInterestsText((profile.interests ?? []).join(", "));
        setTalentsText((profile.talents ?? []).join(", "));
        setGoalsText((profile.goals ?? []).join(", "));
        setVisibility(profile.profile_visibility ?? "public");
        setMessaging(profile.messaging_permission ?? "everyone");
      }

      setLoading(false);
    };

    loadData();
  }, []);

  const filteredDepartments = useMemo(
    () => departments.filter((d) => d.college_id === collegeId),
    [departments, collegeId]
  );

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;

    setError(null);
    setSuccess(null);

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Please upload a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setError("Profile photo must be 2 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${userId}/avatar-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true, contentType: file.type });

      if (uploadError) {
        setError(uploadError.message);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", userId);

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setAvatarUrl(publicUrl);
      setSuccess("Profile photo updated!");
      router.refresh();
    } catch {
      setError("Photo upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      const supabase = createClient();
      const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
      if (cleanUsername.length < 3) {
        setError("Username must be at least 3 letters, numbers, or underscores.");
        setSaving(false);
        return;
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          username: cleanUsername,
          full_name: fullName.trim(),
          display_name: displayName.trim() || fullName.trim(),
          bio: bio.trim(),
          college_id: collegeId || null,
          department_id: departmentId || null,
          course: course.trim(),
          academic_year: academicYear,
          city: city.trim(),
          hometown: hometown.trim() || null,
          show_hometown: showHometown,
          languages: splitCommaList(languagesText),
          show_languages: showLanguages,
          interests: splitCommaList(interestsText),
          talents: splitCommaList(talentsText),
          goals: splitCommaList(goalsText),
          profile_visibility: visibility,
          messaging_permission: messaging,
        })
        .eq("id", userId);

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setSuccess("Profile saved to PostgreSQL!");
      router.refresh();
    } catch {
      setError("Failed to save profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AppShell title="Edit Profile" subtitle="Loading your campus profile...">
        <Card className="p-6 text-sm text-slate-400">Loading...</Card>
      </AppShell>
    );
  }

  if (!userId) {
    return (
      <AppShell title="Edit Profile" subtitle="Sign in to customize your campus profile">
        <Card className="space-y-4 p-6">
          <p className="text-sm text-slate-300">
            You need to be signed in to edit your profile.
          </p>
          <div className="flex gap-3">
            <ButtonLink href="/login">Log in</ButtonLink>
            <ButtonLink href="/signup" variant="secondary">
              Create Account
            </ButtonLink>
          </div>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Edit Profile"
      subtitle="Update your college, department, course, photo, and privacy preferences"
      rightAction={
        <Link
          href="/profile"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Profile
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Photo Upload Card */}
        <Card className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar
                initials={getInitials(displayName || fullName || username)}
                src={avatarUrl}
                alt={displayName || "Profile photo"}
                size="xl"
              />
              <div>
                <h2 className="text-base font-semibold text-white">Profile Photo</h2>
                <p className="text-xs text-slate-400">
                  JPEG, PNG, or WebP · Max 2 MB · Stored securely in Supabase Storage
                </p>
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-600/20 px-4 py-2 text-xs font-medium text-indigo-200 hover:bg-indigo-600/30">
              <Camera className="h-4 w-4" />
              <span>{uploading ? "Uploading..." : "Upload Photo"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                disabled={uploading}
                className="sr-only"
              />
            </label>
          </div>
        </Card>

        {/* Main Profile Form */}
        <form onSubmit={handleSave} className="space-y-5">
          <Card className="space-y-4 p-6">
            <h2 className="text-base font-semibold text-white">Identity & Academics</h2>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="edit-display" className="block text-xs font-medium text-slate-300">
                  Display Name
                </label>
                <input
                  id="edit-display"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="edit-username" className="block text-xs font-medium text-slate-300">
                  Username
                </label>
                <input
                  id="edit-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="edit-college" className="block text-xs font-medium text-slate-300">
                  College / University
                </label>
                <select
                  id="edit-college"
                  value={collegeId}
                  onChange={(e) => {
                    setCollegeId(e.target.value);
                    setDepartmentId("");
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-sm text-white"
                >
                  <option value="">Select college</option>
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="edit-dept" className="block text-xs font-medium text-slate-300">
                  Department
                </label>
                <select
                  id="edit-dept"
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-sm text-white"
                >
                  <option value="">Select department</option>
                  {filteredDepartments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="edit-course" className="block text-xs font-medium text-slate-300">
                  Course / Degree
                </label>
                <input
                  id="edit-course"
                  type="text"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  placeholder="e.g. BSc Computer Science"
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2 text-sm text-white placeholder:text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="edit-year" className="block text-xs font-medium text-slate-300">
                  Academic Year
                </label>
                <select
                  id="edit-year"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-sm text-white"
                >
                  {ACADEMIC_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="edit-bio" className="block text-xs font-medium text-slate-300">
                Bio
              </label>
              <textarea
                id="edit-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell classmates what you are learning or building..."
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2 text-sm text-white placeholder:text-slate-500"
              />
            </div>
          </Card>

          <Card className="space-y-4 p-6">
            <h2 className="text-base font-semibold text-white">
              Interests, Talents & Optional Privacy
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="edit-city" className="block text-xs font-medium text-slate-300">
                  Campus City
                </label>
                <input
                  id="edit-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Mumbai"
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="edit-hometown" className="block text-xs font-medium text-slate-300">
                  Optional Hometown
                </label>
                <input
                  id="edit-hometown"
                  type="text"
                  value={hometown}
                  onChange={(e) => setHometown(e.target.value)}
                  placeholder="Optional"
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="edit-talents" className="block text-xs font-medium text-slate-300">
                  Talents & Skills (comma-separated)
                </label>
                <input
                  id="edit-talents"
                  type="text"
                  value={talentsText}
                  onChange={(e) => setTalentsText(e.target.value)}
                  placeholder="TypeScript, UI Design, Guitar"
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="edit-interests" className="block text-xs font-medium text-slate-300">
                  Interests & Hobbies (comma-separated)
                </label>
                <input
                  id="edit-interests"
                  type="text"
                  value={interestsText}
                  onChange={(e) => setInterestsText(e.target.value)}
                  placeholder="Open Source, Chess, Photography"
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="edit-goals" className="block text-xs font-medium text-slate-300">
                  Shared Goals (comma-separated)
                </label>
                <input
                  id="edit-goals"
                  type="text"
                  value={goalsText}
                  onChange={(e) => setGoalsText(e.target.value)}
                  placeholder="Find hackathon teammates, Build portfolio"
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="edit-languages" className="block text-xs font-medium text-slate-300">
                  Optional Languages (comma-separated)
                </label>
                <input
                  id="edit-languages"
                  type="text"
                  value={languagesText}
                  onChange={(e) => setLanguagesText(e.target.value)}
                  placeholder="English, Hindi"
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid gap-4 border-t border-slate-800/80 pt-4 md:grid-cols-2">
              <div>
                <label htmlFor="edit-visibility" className="block text-xs font-medium text-slate-300">
                  Profile Visibility
                </label>
                <select
                  id="edit-visibility"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as ProfileVisibility)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-sm text-white"
                >
                  <option value="public">Public</option>
                  <option value="college_only">My College Only</option>
                  <option value="private">Private (Followers only)</option>
                </select>
              </div>

              <div>
                <label htmlFor="edit-messaging" className="block text-xs font-medium text-slate-300">
                  Who can message you
                </label>
                <select
                  id="edit-messaging"
                  value={messaging}
                  onChange={(e) => setMessaging(e.target.value as MessagingPermission)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-sm text-white"
                >
                  <option value="everyone">Everyone</option>
                  <option value="college_only">My College Only</option>
                  <option value="followers">Followers Only</option>
                  <option value="none">No one</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <label className="flex items-center justify-between text-xs text-slate-300">
                <span>Show hometown publicly on profile & discovery</span>
                <input
                  type="checkbox"
                  checked={showHometown}
                  onChange={(e) => setShowHometown(e.target.checked)}
                  className="h-4 w-4 accent-indigo-500"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-slate-300">
                <span>Show languages publicly on profile & discovery</span>
                <input
                  type="checkbox"
                  checked={showLanguages}
                  onChange={(e) => setShowLanguages(e.target.checked)}
                  className="h-4 w-4 accent-indigo-500"
                />
              </label>
            </div>
          </Card>

          {error ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-200">
              {error}
            </div>
          ) : null}

          {success ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3 text-xs text-emerald-200">
              {success}
            </div>
          ) : null}

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Profile"}
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
