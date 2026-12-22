"use client";

import React, { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { sampleNotifications } from "@/data/sampleData";

export default function NotificationsPage() {
  const [items, setItems] = useState(sampleNotifications);

  const markAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  return (
    <AppShell
      title="Notifications"
      subtitle="Follows, post reactions, community updates, and official campus notices"
      rightAction={
        <Button variant="outline" onClick={markAllRead}>
          <CheckCheck className="h-4 w-4" />
          Mark all read
        </Button>
      }
    >
      {items.length > 0 ? (
        <div className="space-y-3">
          {items.map((item) => (
            <Card
              key={item.id}
              className={`flex items-start justify-between gap-4 p-4 ${
                item.unread ? "border-indigo-500/40 bg-indigo-950/20" : ""
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-white">{item.title}</h2>
                  {item.unread ? <Badge variant="indigo">New</Badge> : null}
                </div>
                <p className="mt-1 text-xs text-slate-300">{item.detail}</p>
              </div>
              <span className="shrink-0 text-xs text-slate-500">{item.timeAgo}</span>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="You're all caught up"
          description="New activity from your college, communities, and followers will show up here."
        />
      )}
    </AppShell>
  );
}
