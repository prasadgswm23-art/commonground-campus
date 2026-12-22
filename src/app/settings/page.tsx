"use client";

import React, { useState } from "react";
import { Lock, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, PrototypeBanner } from "@/components/ui/Primitives";
import { currentStudent } from "@/data/sampleData";
import type { MessagingPermission, ProfileVisibility } from "@/types/domain";

export default function SettingsPage() {
  const [visibility, setVisibility] = useState<ProfileVisibility>(
    currentStudent.profileVisibility
  );
  const [messaging, setMessaging] = useState<MessagingPermission>(
    currentStudent.messagingPermission
  );
  const [showHometown, setShowHometown] = useState(currentStudent.showHometown);
  const [showLanguages, setShowLanguages] = useState(currentStudent.showLanguages);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(true);
  };

  return (
    <AppShell
      title="Settings"
      subtitle="Control profile visibility, optional personal details, messaging permissions, and safety"
    >
      <div className="space-y-6">
        <PrototypeBanner message="Prototype Settings: Changes here update local UI state. Backend persistence and Supabase RLS enforcement will be wired in Milestone 2." />

        <form onSubmit={handleSave} className="space-y-5">
          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Lock className="h-4 w-4 text-indigo-300" />
              Profile & Discovery Privacy
            </h2>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="visibility-select"
                  className="block text-xs font-medium text-slate-300"
                >
                  Who can view your full profile?
                </label>
                <select
                  id="visibility-select"
                  value={visibility}
                  onChange={(e) => {
                    setVisibility(e.target.value as ProfileVisibility);
                    setSavedNotice(false);
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-sm text-white"
                >
                  <option value="public">Public (All verified campuses)</option>
                  <option value="college_only">My College Only</option>
                  <option value="private">Private (Followers only)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="messaging-select"
                  className="block text-xs font-medium text-slate-300"
                >
                  Who can send you direct messages?
                </label>
                <select
                  id="messaging-select"
                  value={messaging}
                  onChange={(e) => {
                    setMessaging(e.target.value as MessagingPermission);
                    setSavedNotice(false);
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#070b16] px-3 py-2 text-sm text-white"
                >
                  <option value="everyone">Everyone on platform</option>
                  <option value="college_only">Students & Faculty in my college</option>
                  <option value="followers">People I follow</option>
                  <option value="none">No one</option>
                </select>
              </div>
            </div>

            <div className="mt-5 space-y-3 border-t border-slate-800/80 pt-4">
              <label className="flex items-center justify-between gap-3 text-sm text-slate-200">
                <span>
                  Show optional <strong>Hometown</strong> publicly on my profile & discovery
                </span>
                <input
                  type="checkbox"
                  checked={showHometown}
                  onChange={(e) => {
                    setShowHometown(e.target.checked);
                    setSavedNotice(false);
                  }}
                  className="h-4 w-4 accent-indigo-500"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-sm text-slate-200">
                <span>
                  Show optional <strong>Languages</strong> publicly on my profile & discovery
                </span>
                <input
                  type="checkbox"
                  checked={showLanguages}
                  onChange={(e) => {
                    setShowLanguages(e.target.checked);
                    setSavedNotice(false);
                  }}
                  className="h-4 w-4 accent-indigo-500"
                />
              </label>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                {savedNotice
                  ? "Preferences updated in prototype session."
                  : "You can change these anytime."}
              </span>
              <Button type="submit">Save Preferences (Prototype)</Button>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              Safety & Platform Safeguards
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-400">
              <li>• Exact live GPS location and private contact info are never collected or exposed.</li>
              <li>• Government ID documents are not collected in this prototype.</li>
              <li>• Blocking and reporting workflows will be backed by PostgreSQL in Milestone 3.</li>
            </ul>
          </Card>
        </form>
      </div>
    </AppShell>
  );
}
