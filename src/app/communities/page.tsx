"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Lock, Plus, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { sampleCommunities } from "@/data/sampleData";
import type { CommunityCategory } from "@/types/domain";

const categories: ("All" | CommunityCategory)[] = [
  "All",
  "College",
  "Department",
  "Course & Year",
  "Talent",
  "Interest",
  "Cultural & Language",
  "Sports & Fitness",
  "Professional & Career",
];

export default function CommunitiesPage() {
  const [selectedCategory, setSelectedCategory] = useState<"All" | CommunityCategory>("All");
  const [joinedIds, setJoinedIds] = useState<string[]>(
    sampleCommunities.filter((c) => c.isJoined).map((c) => c.id)
  );

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return sampleCommunities;
    return sampleCommunities.filter((c) => c.category === selectedCategory);
  }, [selectedCategory]);

  const toggleJoin = (id: string) => {
    setJoinedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <AppShell
      title="Communities"
      subtitle="Join department hubs, talent circles, sports clubs, and career builder groups"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border border-violet-500/40 bg-violet-600/20 text-violet-200"
                    : "border border-slate-800 bg-[#0e1528] text-slate-400 hover:text-slate-200"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {filtered.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((comm) => {
              const joined = joinedIds.includes(comm.id);
              return (
                <Card key={comm.id} className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant="violet">{comm.category}</Badge>
                      <Badge variant="outline">
                        <Lock className="h-3 w-3" />
                        {comm.privacy}
                      </Badge>
                    </div>

                    <Link
                      href={`/communities/${comm.slug}`}
                      className="mt-3 block text-lg font-semibold text-white hover:text-indigo-300"
                    >
                      {comm.name}
                    </Link>

                    {comm.collegeName ? (
                      <p className="mt-0.5 text-xs text-indigo-300">{comm.collegeName}</p>
                    ) : null}

                    <p className="mt-2.5 text-sm text-slate-300">{comm.description}</p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                      <Users className="h-3.5 w-3.5" />
                      {comm.memberCount + (joined && !comm.isJoined ? 1 : 0)} members
                    </span>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/communities/${comm.slug}`}
                        className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                      >
                        Open
                      </Link>
                      <Button
                        variant={joined ? "secondary" : "primary"}
                        className="px-3 py-1.5 text-xs"
                        onClick={() => toggleJoin(comm.id)}
                      >
                        {joined ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Joined
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Join
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No communities in this category yet"
            description="Sample communities for this category will be added as campuses grow in Milestone 2."
            action={
              <Button variant="secondary" onClick={() => setSelectedCategory("All")}>
                Show All Communities
              </Button>
            }
          />
        )}
      </div>
    </AppShell>
  );
}
