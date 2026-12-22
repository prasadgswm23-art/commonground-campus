"use client";

import React, { useMemo, useState } from "react";
import { Briefcase, Clock, MapPin } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Card, EmptyState, PrototypeBanner } from "@/components/ui/Primitives";
import { sampleOpportunities } from "@/data/sampleData";
import type { OpportunityCategory } from "@/types/domain";

const categories: ("All" | OpportunityCategory)[] = [
  "All",
  "Internship",
  "Hackathon",
  "Project",
  "Competition",
  "Startup Team",
  "Freelance",
  "Volunteering",
  "Talent Audition",
];

export default function OpportunitiesPage() {
  const [selected, setSelected] = useState<"All" | OpportunityCategory>("All");

  const filtered = useMemo(() => {
    if (selected === "All") return sampleOpportunities;
    return sampleOpportunities.filter((o) => o.category === selected);
  }, [selected]);

  return (
    <AppShell
      title="Opportunities"
      subtitle="Internships, hackathon teammates, projects, volunteering, and talent auditions"
    >
      <div className="space-y-6">
        <PrototypeBanner message="Prototype View: Sample campus and student-posted opportunities. Creation and application workflows arrive in Milestone 3." />

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelected(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                selected === cat
                  ? "border border-indigo-500/40 bg-indigo-600/20 text-indigo-200"
                  : "border border-slate-800 bg-[#0e1528] text-slate-400 hover:text-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((opp) => (
              <Card key={opp.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="indigo">{opp.category}</Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                      <Clock className="h-3.5 w-3.5" />
                      Deadline: {opp.deadline}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-semibold text-white">{opp.title}</h2>
                  <p className="mt-1 text-xs text-indigo-300">
                    Posted by {opp.postedBy} · {opp.collegeName}
                  </p>

                  <p className="mt-3 text-sm text-slate-300">{opp.description}</p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {opp.tags.map((tag) => (
                      <Badge key={tag} variant="outline">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    {opp.location}
                  </span>
                  <span className="font-medium text-slate-500">
                    Apply (Milestone 3)
                  </span>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Briefcase className="h-6 w-6" />}
            title="No opportunities in this category yet"
            description="Check back or switch categories to explore internships, hackathons, and student collaborations."
          />
        )}
      </div>
    </AppShell>
  );
}
