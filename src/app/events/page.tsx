"use client";

import React, { useState } from "react";
import { Calendar, Check, Flag, Globe, MapPin, Star } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, PrototypeBanner } from "@/components/ui/Primitives";
import { sampleEvents } from "@/data/sampleData";

export default function EventsPage() {
  const [rsvp, setRsvp] = useState<Record<string, "interested" | "attending" | null>>({
    "evt-1": "attending",
  });
  const [reportedIds, setReportedIds] = useState<string[]>([]);

  return (
    <AppShell
      title="Events"
      subtitle="Workshops, club meetups, hackathons, and campus activities"
    >
      <div className="space-y-6">
        <PrototypeBanner message="Prototype View: Event RSVP toggles and reporting update local state here. Database persistence arrives in Milestone 3." />

        <div className="grid gap-5 md:grid-cols-2">
          {sampleEvents.map((evt) => {
            const status = rsvp[evt.id] ?? null;
            const isReported = reportedIds.includes(evt.id);

            return (
              <Card key={evt.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant={evt.isOnline ? "violet" : "indigo"}>
                      {evt.isOnline ? (
                        <>
                          <Globe className="h-3 w-3" />
                          Online
                        </>
                      ) : (
                        <>
                          <MapPin className="h-3 w-3" />
                          On Campus
                        </>
                      )}
                    </Badge>
                    <Badge variant="outline">{evt.visibility}</Badge>
                  </div>

                  <h2 className="mt-3 text-lg font-semibold text-white">{evt.title}</h2>
                  <p className="mt-1 text-xs font-medium text-indigo-300">
                    {evt.collegeName}
                    {evt.communityName ? ` · ${evt.communityName}` : ""}
                  </p>

                  <p className="mt-3 text-sm text-slate-300">{evt.description}</p>

                  <div className="mt-4 space-y-1.5 rounded-xl border border-slate-800 bg-[#0b1122] p-3 text-xs text-slate-300">
                    <p className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                      <span>
                        {evt.dateLabel} · {evt.timeLabel}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-violet-400" />
                      <span>{evt.venue}</span>
                    </p>
                    <p className="text-slate-400">Organizer: {evt.organizerName}</p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-4">
                  <div className="flex items-center gap-2">
                    <Button
                      variant={status === "interested" ? "secondary" : "outline"}
                      className="px-3 py-1.5 text-xs"
                      onClick={() =>
                        setRsvp((prev) => ({
                          ...prev,
                          [evt.id]: status === "interested" ? null : "interested",
                        }))
                      }
                    >
                      <Star className="h-3.5 w-3.5" />
                      Interested ({evt.interestedCount + (status === "interested" ? 1 : 0)})
                    </Button>
                    <Button
                      variant={status === "attending" ? "primary" : "secondary"}
                      className="px-3 py-1.5 text-xs"
                      onClick={() =>
                        setRsvp((prev) => ({
                          ...prev,
                          [evt.id]: status === "attending" ? null : "attending",
                        }))
                      }
                    >
                      <Check className="h-3.5 w-3.5" />
                      Attending ({evt.attendingCount + (status === "attending" ? 1 : 0)})
                    </Button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setReportedIds((prev) =>
                        prev.includes(evt.id) ? prev : [...prev, evt.id]
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-amber-300"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    {isReported ? "Reported" : "Report"}
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
