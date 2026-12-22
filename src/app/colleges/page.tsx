"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, MapPin, Search, ShieldCheck, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Card, EmptyState } from "@/components/ui/Primitives";
import { sampleColleges } from "@/data/sampleData";

export default function CollegesPage() {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sampleColleges;
    return sampleColleges.filter((c) =>
      [c.name, c.shortName, c.city, c.state, c.description]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [query]);

  return (
    <AppShell
      title="Colleges"
      subtitle="Explore verified campuses, departments, faculty directories, and official college hubs"
    >
      <div className="space-y-6">
        <Card className="p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search colleges by name, city, or short code..."
              className="w-full rounded-xl border border-slate-700/80 bg-[#070b16] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500"
            />
          </div>
        </Card>

        {filtered.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((college) => (
              <Card key={college.id} className="overflow-hidden">
                <div className={`h-20 bg-gradient-to-r ${college.accentColor}`} />
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/colleges/${college.slug}`}
                        className="text-lg font-semibold text-white hover:text-indigo-300"
                      >
                        {college.name}
                      </Link>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                        <MapPin className="h-3.5 w-3.5" />
                        {college.city}, {college.state}
                      </p>
                    </div>
                    {college.isVerified ? (
                      <Badge variant="emerald">
                        <ShieldCheck className="h-3 w-3" />
                        Verified
                      </Badge>
                    ) : null}
                  </div>

                  <p className="mt-3 text-sm text-slate-300">{college.description}</p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {college.departments.map((dept) => (
                      <Badge key={dept.id} variant="outline">
                        {dept.name}
                      </Badge>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-indigo-300" />
                      {college.studentCount} students · {college.communityCount} communities
                    </span>
                    <Link
                      href={`/colleges/${college.slug}`}
                      className="font-medium text-indigo-300 hover:text-indigo-200"
                    >
                      Open Campus →
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Building2 className="h-6 w-6" />}
            title="No matching colleges found"
            description="Try searching another campus name or city."
          />
        )}
      </div>
    </AppShell>
  );
}
