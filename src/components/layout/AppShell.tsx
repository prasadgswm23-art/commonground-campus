"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Briefcase,
  Building2,
  Calendar,
  Compass,
  Home,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { siteConfig, type NavItem } from "@/config/site";
import { Avatar } from "@/components/ui/Primitives";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { getInitials } from "@/lib/supabase/queries";

const iconMap: Record<NavItem["icon"], React.ComponentType<{ className?: string }>> = {
  home: Home,
  compass: Compass,
  building: Building2,
  users: Users,
  calendar: Calendar,
  briefcase: Briefcase,
  message: MessageSquare,
  user: User,
  bell: Bell,
  settings: Settings,
};

export function AppShell({
  title,
  subtitle,
  rightAction,
  children,
}: {
  title: string;
  subtitle?: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [authUser, setAuthUser] = useState<{
    id: string;
    displayName: string;
    subtitle: string;
    initials: string;
    avatarUrl?: string | null;
  } | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    let isMounted = true;

    const refreshUnread = async (uid: string) => {
      const [{ count: msgCount }, { count: notifCount }] = await Promise.all([
        supabase
          .from("messages")
          .select("*", { count: "exact", head: true })
          .eq("is_read", false)
          .neq("sender_id", uid),
        supabase
          .from("notifications")
          .select("*", { count: "exact", head: true })
          .eq("recipient_id", uid)
          .eq("is_read", false),
      ]);
      if (isMounted) {
        setUnreadCount(msgCount ?? 0);
        setUnreadNotifications(notifCount ?? 0);
      }
    };

    const loadUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!isMounted) return;
      if (!user) {
        setAuthUser(null);
        setUnreadCount(0);
        setUnreadNotifications(0);
        return;
      }

      const [{ data: profile }] = await Promise.all([
        supabase
          .from("profiles")
          .select("display_name, full_name, avatar_url, course, colleges(short_name)")
          .eq("id", user.id)
          .maybeSingle(),
        refreshUnread(user.id),
      ]);

      if (!isMounted) return;
      const name =
        profile?.display_name ||
        profile?.full_name ||
        user.email?.split("@")[0] ||
        "Student";
      const collegeRel = Array.isArray(profile?.colleges)
        ? profile?.colleges[0]
        : profile?.colleges;
      const collegeShort = collegeRel?.short_name || "Campus";
      const course = profile?.course || "Student";

      setAuthUser({
        id: user.id,
        displayName: name,
        subtitle: `${collegeShort} · ${course}`,
        initials: getInitials(name),
        avatarUrl: profile?.avatar_url ?? null,
      });
    };

    loadUser();

    return () => {
      isMounted = false;
    };
  }, [pathname]);

  // Subscribe to Realtime message & notification updates for live badges
  useEffect(() => {
    if (!authUser?.id || !isSupabaseConfigured()) return;
    const supabase = createClient();

    const fetchUnread = async () => {
      const { count } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("is_read", false)
        .neq("sender_id", authUser.id);
      setUnreadCount(count ?? 0);
    };

    const fetchUnreadNotifs = async () => {
      const { count } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("recipient_id", authUser.id)
        .eq("is_read", false);
      setUnreadNotifications(count ?? 0);
    };

    const onLocalRead = () => {
      fetchUnread();
    };
    const onLocalNotifRead = () => {
      fetchUnreadNotifs();
    };
    window.addEventListener("cupid:messages-read", onLocalRead);
    window.addEventListener("cupid:notifications-read", onLocalNotifRead);

    const channel = supabase
      .channel(`unread-badge-${authUser.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const msg = payload.new as { sender_id?: string; is_read?: boolean };
          if (msg.sender_id !== authUser.id && !msg.is_read) {
            fetchUnread();
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        () => {
          fetchUnread();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${authUser.id}`,
        },
        () => {
          fetchUnreadNotifs();
        }
      )
      .subscribe();

    return () => {
      window.removeEventListener("cupid:messages-read", onLocalRead);
      window.removeEventListener("cupid:notifications-read", onLocalNotifRead);
      supabase.removeChannel(channel);
    };
  }, [authUser?.id]);

  const handleSignOut = async () => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    setAuthUser(null);
    router.push("/login");
    router.refresh();
  };

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href + "/"));

  const mobilePrimaryItems = siteConfig.navItems.filter((item) => item.mobilePrimary);

  return (
    <div className="min-h-screen bg-[#070b16] text-slate-100">
      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#0a1020]/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white">
            {siteConfig.shortName}
          </div>
          <span className="text-base font-semibold tracking-tight text-white">
            {siteConfig.name}
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/notifications"
            aria-label="Notifications"
            className="relative rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-slate-200 hover:bg-slate-800"
          >
            <Bell className="h-5 w-5" />
            {unreadNotifications > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-[#0a1020]">
                {unreadNotifications > 9 ? "9+" : unreadNotifications}
              </span>
            ) : null}
          </Link>
          <Link
            href="/messages"
            aria-label="Messages"
            className="relative rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-slate-200 hover:bg-slate-800"
          >
            <MessageSquare className="h-5 w-5" />
            {unreadCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-500 px-1 text-[10px] font-bold text-white ring-2 ring-[#0a1020]">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-slate-200 hover:bg-slate-800"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden">
          <nav
            aria-label="Mobile navigation"
            className="flex h-full w-72 flex-col justify-between border-r border-slate-800 bg-[#0b1122] p-4"
          >
            <div>
              <div className="mb-5 flex items-center justify-between">
                <span className="text-base font-semibold text-white">
                  {siteConfig.name}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-1">
                {siteConfig.navItems.map((item) => {
                  const Icon = iconMap[item.icon];
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? "bg-indigo-600/20 text-indigo-200 border border-indigo-500/30"
                          : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {authUser ? (
              <div className="space-y-2">
                <div className="rounded-xl border border-slate-800 bg-[#0e1528] p-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      initials={authUser.initials}
                      src={authUser.avatarUrl}
                      alt={authUser.displayName}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {authUser.displayName}
                      </p>
                      <p className="truncate text-[11px] text-indigo-300">
                        {authUser.subtitle}
                      </p>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Log out
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <LogIn className="h-3.5 w-3.5" />
                Log in / Sign up
              </Link>
            )}
          </nav>
        </div>
      ) : null}

      <div className="mx-auto flex max-w-7xl">
        {/* Desktop Left Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-slate-800/80 bg-[#0a1020] px-4 py-5 lg:flex">
          <div className="space-y-6">
            <Link href="/" className="flex items-center gap-3 px-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white shadow-md shadow-indigo-950/60">
                {siteConfig.shortName}
              </div>
              <div>
                <div className="text-base font-semibold tracking-tight text-white">
                  {siteConfig.name}
                </div>
                <div className="text-[11px] text-slate-400">Campus Network</div>
              </div>
            </Link>

            <nav aria-label="Main navigation" className="space-y-1">
              {siteConfig.navItems.map((item) => {
                const Icon = iconMap[item.icon];
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "border border-indigo-500/30 bg-indigo-600/20 text-indigo-200"
                        : "border border-transparent text-slate-300 hover:bg-slate-800/60 hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-indigo-300" : "text-slate-400"
                      }`}
                    />
                    <span className="flex-1">{item.label}</span>
                    {item.href === "/messages" && unreadCount > 0 ? (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-500 px-1.5 text-[11px] font-bold text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    ) : null}
                    {item.href === "/notifications" && unreadNotifications > 0 ? (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">
                        {unreadNotifications > 99 ? "99+" : unreadNotifications}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-indigo-500/20 bg-indigo-950/30 p-3 text-xs text-slate-300">
              <div className="flex items-center gap-1.5 font-medium text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Milestone 2 Active</span>
              </div>
              <p className="mt-1 leading-relaxed text-slate-400">
                Supabase Auth, persistent profiles, avatars & follows are enabled.
              </p>
            </div>

            {authUser ? (
              <div className="space-y-2">
                <Link
                  href="/profile"
                  className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#0e1528] p-2.5 transition-colors hover:border-slate-700"
                >
                  <Avatar
                    initials={authUser.initials}
                    src={authUser.avatarUrl}
                    alt={authUser.displayName}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">
                      {authUser.displayName}
                    </p>
                    <p className="truncate text-[11px] text-indigo-300">
                      {authUser.subtitle}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Log out
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <LogIn className="h-3.5 w-3.5" />
                Log in / Sign up
              </Link>
            )}
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="min-w-0 flex-1 pb-24 lg:pb-12">
          <div className="border-b border-slate-800/80 bg-[#090f1e]/80 px-4 py-5 sm:px-8">
            <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                  {title}
                </h1>
                {subtitle ? (
                  <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
                ) : null}
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <Link
                  href="/notifications"
                  aria-label="Notifications"
                  className="relative hidden items-center gap-2 rounded-xl border border-slate-800 bg-[#0e1528] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-indigo-500/40 hover:bg-slate-800/80 lg:inline-flex"
                >
                  <Bell className="h-4 w-4 text-indigo-300" />
                  {unreadNotifications > 0 ? (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {unreadNotifications > 99 ? "99+" : unreadNotifications}
                    </span>
                  ) : null}
                </Link>
                <Link
                  href="/messages"
                  className="relative hidden items-center gap-2 rounded-xl border border-slate-800 bg-[#0e1528] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-indigo-500/40 hover:bg-slate-800/80 lg:inline-flex"
                >
                  <MessageSquare className="h-4 w-4 text-indigo-300" />
                  <span>Messages</span>
                  {unreadCount > 0 ? (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  ) : null}
                </Link>
                {rightAction ? <div>{rightAction}</div> : null}
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-5xl px-4 py-6 sm:px-8">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Primary mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-slate-800 bg-[#0a1020]/95 px-2 py-2 backdrop-blur lg:hidden"
      >
        {mobilePrimaryItems.map((item) => {
          const Icon = iconMap[item.icon];
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium ${
                active ? "text-indigo-300" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <div className="relative">
                <Icon className="h-5 w-5" />
                {item.href === "/messages" && unreadCount > 0 ? (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-500 px-1 text-[10px] font-bold text-white ring-2 ring-[#0a1020]">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                ) : null}
              </div>
              <span>{item.label === "Discover People" ? "Discover" : item.label === "My Profile" ? "Profile" : item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
