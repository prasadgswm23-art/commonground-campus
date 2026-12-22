import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, MapPin, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PostCard } from "@/components/social/PostCard";
import { ProfileCard } from "@/components/social/ProfileCard";
import { Badge, Card, EmptyState } from "@/components/ui/Primitives";
import {
  sampleColleges,
  sampleEvents,
  samplePosts,
  sampleProfiles,
} from "@/data/sampleData";

export function generateStaticParams() {
  return sampleColleges.map((college) => ({ slug: college.slug }));
}

export default async function CollegeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const college = sampleColleges.find((c) => c.slug === slug);

  if (!college) {
    notFound();
  }

  const collegePosts = samplePosts.filter((p) => p.collegeId === college.id);
  const facultyMembers = sampleProfiles.filter(
    (p) => p.collegeId === college.id && (p.role === "faculty" || p.role === "college_admin")
  );
  const collegeEvents = sampleEvents.filter((e) => e.collegeName === college.name);

  return (
    <AppShell
      title={college.name}
      subtitle={`${college.city}, ${college.state} · ${college.departments.length} Departments`}
    >
      <div className="space-y-6">
        <Card className="overflow-hidden">
          <div className={`h-28 bg-gradient-to-r ${college.accentColor}`} />
          <div className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-5 w-5 text-indigo-300" />
                <span className="text-sm font-semibold text-white">
                  {college.shortName} Campus Hub
                </span>
                {college.isVerified ? (
                  <Badge variant="emerald">
                    <ShieldCheck className="h-3 w-3" />
                    Verified Campus
                  </Badge>
                ) : null}
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                <MapPin className="h-3.5 w-3.5" />
                {college.city}, {college.state}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {college.description}
            </p>
          </div>
        </Card>

        {/* Departments */}
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-white">Departments</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {college.departments.map((dept) => (
              <Card key={dept.id} className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">{dept.name}</h3>
                  <Badge variant="indigo">{dept.code}</Badge>
                </div>
                <p className="mt-2 text-xs text-slate-400">{dept.description}</p>
                <p className="mt-3 text-xs font-medium text-indigo-300">
                  {dept.studentCount} students
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Faculty & Campus Staff */}
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-white">
            Verified Faculty & Campus Coordinators
          </h2>
          {facultyMembers.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {facultyMembers.map((member) => (
                <ProfileCard key={member.id} profile={member} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<ShieldCheck className="h-6 w-6" />}
              title="No verified faculty listed yet"
              description="Faculty verification is admin-controlled and will be enabled in Milestone 4."
            />
          )}
        </section>

        {/* Campus Events */}
        {collegeEvents.length > 0 ? (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Upcoming Campus Events</h2>
              <Link href="/events" className="text-xs text-indigo-300 hover:text-indigo-200">
                View all events →
              </Link>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {collegeEvents.map((evt) => (
                <Card key={evt.id} className="p-4">
                  <p className="text-sm font-semibold text-white">{evt.title}</p>
                  <p className="mt-1 text-xs text-indigo-300">
                    {evt.dateLabel} · {evt.timeLabel}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">{evt.description}</p>
                </Card>
              ))}
            </div>
          </section>
        ) : null}

        {/* Campus Posts */}
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-white">
            College Posts & Announcements
          </h2>
          {collegePosts.length > 0 ? (
            <div className="space-y-4">
              {collegePosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Building2 className="h-6 w-6" />}
              title="No campus posts yet"
              description="Official announcements and student posts for this college will appear here."
            />
          )}
        </section>
      </div>
    </AppShell>
  );
}
