import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Compass,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { Badge, ButtonLink, Card } from "@/components/ui/Primitives";
import { sampleColleges, sampleCommunities } from "@/data/sampleData";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#070b16] text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-[#090f1e]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white">
              {siteConfig.shortName}
            </div>
            <span className="text-lg font-semibold tracking-tight text-white">
              {siteConfig.name}
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-slate-300 md:flex">
            <Link href="/discover" className="hover:text-white">
              Discover People
            </Link>
            <Link href="/colleges" className="hover:text-white">
              Colleges
            </Link>
            <Link href="/communities" className="hover:text-white">
              Communities
            </Link>
            <Link href="/feed" className="hover:text-white">
              Campus Feed
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <ButtonLink href="/login" variant="ghost">
              Log in
            </ButtonLink>
            <ButtonLink href="/signup" variant="primary">
              Join Campus
            </ButtonLink>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="max-w-3xl">
          <Badge variant="indigo" className="mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            Student-First Campus Discovery · Milestone 1 Prototype
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Find your classmates, campus communities, and builders—structured by college.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
            {siteConfig.name} helps students discover peers across departments, courses,
            interests, talents, and events—without dating-app mechanics, noisy feeds, or
            vanity algorithms.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink href="/feed" variant="primary" className="px-5 py-2.5">
              Explore Prototype Feed
              <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <ButtonLink href="/discover" variant="outline" className="px-5 py-2.5">
              <Compass className="h-4 w-4" />
              Discover People
            </ButtonLink>
            <ButtonLink href="/colleges" variant="secondary" className="px-5 py-2.5">
              <Building2 className="h-4 w-4" />
              Browse Colleges
            </ButtonLink>
          </div>
        </div>

        {/* Value Pillars */}
        <div className="mt-16 grid gap-5 md:grid-cols-3">
          <Card className="p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
              <Building2 className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-white">
              College & Department Identity
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Every profile highlights your college, department, course, and academic year so
              finding classmates and study partners takes seconds.
            </p>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-white">
              Purposeful Communities
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Join department hubs, coding guilds, music jam circles, and sports clubs—each
              with clear rules, moderators, and privacy controls.
            </p>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-white">
              Privacy & Verified Faculty
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Optional personal details stay private unless you share them, and official
              faculty or college admin badges require verified approval.
            </p>
          </Card>
        </div>

        {/* Live Preview Stats from Sample Data */}
        <div className="mt-14 grid gap-5 lg:grid-cols-2">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-indigo-300">
                Sample Campuses
              </h3>
              <Link href="/colleges" className="text-xs text-slate-400 hover:text-white">
                View all →
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {sampleColleges.map((college) => (
                <Link
                  key={college.id}
                  href={`/colleges/${college.slug}`}
                  className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-[#0b1122] px-4 py-3 transition-colors hover:border-indigo-500/40"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{college.name}</p>
                    <p className="text-xs text-slate-400">
                      {college.city}, {college.state} · {college.departments.length} departments
                    </p>
                  </div>
                  <Badge variant="outline">{college.shortName}</Badge>
                </Link>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-violet-300">
                Active Communities
              </h3>
              <Link href="/communities" className="text-xs text-slate-400 hover:text-white">
                Browse all →
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {sampleCommunities.slice(0, 3).map((comm) => (
                <Link
                  key={comm.id}
                  href={`/communities/${comm.slug}`}
                  className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-[#0b1122] px-4 py-3 transition-colors hover:border-violet-500/40"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{comm.name}</p>
                    <p className="text-xs text-slate-400">
                      {comm.category} · {comm.memberCount} members
                    </p>
                  </div>
                  <Badge variant="violet">{comm.privacy}</Badge>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
