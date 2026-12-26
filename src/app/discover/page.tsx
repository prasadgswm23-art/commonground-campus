"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Compass, RotateCcw, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ProfileCard } from "@/components/social/ProfileCard";
import { Button, ButtonLink, Card, EmptyState } from "@/components/ui/Primitives";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  mapDbProfileToUserProfile,
  type DbCollege,
  type DbProfileRow,
} from "@/lib/supabase/queries";
import type { UserProfile } from "@/types/domain";

export default function DiscoverPage() {
  const [loading, setLoading] = useState(() => isSupabaseConfigured());
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [colleges, setColleges] = useState<DbCollege[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [followStatusMap, setFollowStatusMap] = useState<
    Record<string, "pending" | "accepted">
  >({});

  const [query, setQuery] = useState("");
  const [collegeId, setCollegeId] = useState("all");
  const [department, setDepartment] = useState("all");
  const [academicYear, setAcademicYear] = useState("all");
  const [city, setCity] = useState("all");
  const [language, setLanguage] = useState("all");

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    const supabase = createClient();
    const loadDiscovery = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setCurrentUserId(user?.id ?? null);

      const [{ data: collegeRows }, { data: profileRows }, followRows] =
        await Promise.all([
          supabase.from("colleges").select("*").order("name"),
          supabase
            .from("profiles")
            .select("*, colleges(id, name, short_name), departments(id, name)")
            .order("created_at", { ascending: false }),
          user
            ? supabase
                .from("follows")
                .select("following_id, status")
                .eq("follower_id", user.id)
            : Promise.resolve({ data: [] }),
        ]);

      if (collegeRows) setColleges(collegeRows);
      if (profileRows) {
        setProfiles(
          (profileRows as unknown as DbProfileRow[]).map((row) =>
            mapDbProfileToUserProfile(row)
          )
        );
      }
      if (followRows.data) {
        const map: Record<string, "pending" | "accepted"> = {};
        for (const f of followRows.data) {
          map[f.following_id] = f.status as "pending" | "accepted";
        }
        setFollowStatusMap(map);
      }
      setLoading(false);
    };

    loadDiscovery();
  }, []);

  const departments = useMemo(
    () =>
      Array.from(
        new Set(
          profiles
            .map((p) => p.departmentName)
            .filter((d) => d && d !== "Department not set")
        )
      ),
    [profiles]
  );

  const years = useMemo(
    () => Array.from(new Set(profiles.map((p) => p.academicYear).filter(Boolean))),
    [profiles]
  );

  const cities = useMemo(
    () =>
      Array.from(
        new Set(profiles.map((p) => p.city).filter((c) => c && c !== "City not set"))
      ),
    [profiles]
  );

  const publicLanguages = useMemo(() => {
    const langs = new Set<string>();
    profiles.forEach((p) => {
      if (p.showLanguages) {
        p.languages.forEach((l) => langs.add(l));
      }
    });
    return Array.from(langs);
  }, [profiles]);

  const filteredProfiles = useMemo(() => {
    const q = query.trim().toLowerCase();

    return profiles.filter((profile) => {
      if (collegeId !== "all" && profile.collegeId !== collegeId) return false;
      if (department !== "all" && profile.departmentName !== department) return false;
      if (academicYear !== "all" && profile.academicYear !== academicYear) return false;
      if (city !== "all" && profile.city !== city) return false;
      if (
        language !== "all" &&
        (!profile.showLanguages || !profile.languages.includes(language))
      ) {
        return false;
      }

      if (q) {
        const searchable = [
          profile.displayName,
          profile.username,
          profile.collegeName,
          profile.departmentName,
          profile.course,
          profile.city,
          profile.showHometown ? profile.hometown ?? "" : "",
          ...profile.interests,
          ...profile.talents,
          ...profile.goals,
        ]
          .join(" ")
          .toLowerCase();
        if (!searchable.includes(q)) return false;
      }

      return true;
    });
  }, [profiles, query, collegeId, department, academicYear, city, language]);

  const resetFilters = () => {
    setQuery("");
    setCollegeId("all");
    setDepartment("all");
    setAcademicYear("all");
    setCity("all");
    setLanguage("all");
  };

  return (
    <AppShell
      title="Discover People"
      subtitle="Find classmates, mentors, and collaborators by college, department, skills, and shared goals"
    >
      <div className="space-y-6">
        <Card className="p-5">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="md:col-span-2 lg:col-span-4">
              <label htmlFor="discover-search" className="sr-only">
                Search by name, course, talent, interest, hometown, or goal
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="discover-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name, course, talent, interest, public hometown, or goal..."
                  className="w-full rounded-xl border border-slate-700/80 bg-[#070b16] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            <select
              aria-label="Filter by college"
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              className="rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-sm text-slate-200"
            >
              <option value="all">All Colleges</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-sm text-slate-200"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by academic year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-sm text-slate-200"
            >
              <option value="all">All Years & Roles</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-sm text-slate-200"
            >
              <option value="all">All Cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by public language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-sm text-slate-200 lg:col-span-3"
            >
              <option value="all">Any Public Language</option>
              {publicLanguages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>

            <Button variant="outline" onClick={resetFilters}>
              <RotateCcw className="h-4 w-4" />
              Reset Filters
            </Button>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Showing {filteredProfiles.length} of {profiles.length} database profiles.
            Private profiles, hometowns, and languages are protected by PostgreSQL Row Level
            Security.
          </p>
        </Card>

        {loading ? (
          <Card className="p-6 text-sm text-slate-400">
            Loading students from Supabase...
          </Card>
        ) : filteredProfiles.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredProfiles.map((profile) => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                currentUserId={currentUserId}
                initialFollowStatus={followStatusMap[profile.id] ?? "none"}
              />
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title="No student profiles in your database yet"
            description="Run the SQL migration in Supabase and create your first student account to appear here!"
            action={<ButtonLink href="/signup">Create First Account</ButtonLink>}
          />
        ) : (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title="No matching students or faculty found"
            description="Try broadening your college, department, or keyword filters."
            action={
              <Button variant="secondary" onClick={resetFilters}>
                Clear All Filters
              </Button>
            }
          />
        )}
      </div>
    </AppShell>
  );
}
