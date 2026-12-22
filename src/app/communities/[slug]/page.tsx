import { notFound } from "next/navigation";
import { Lock, Shield, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PostCard } from "@/components/social/PostCard";
import { ProfileCard } from "@/components/social/ProfileCard";
import { Badge, Card, EmptyState } from "@/components/ui/Primitives";
import {
  sampleCommunities,
  samplePosts,
  sampleProfiles,
} from "@/data/sampleData";

export function generateStaticParams() {
  return sampleCommunities.map((community) => ({ slug: community.slug }));
}

export default async function CommunityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const community = sampleCommunities.find((c) => c.slug === slug);

  if (!community) {
    notFound();
  }

  const communityPosts = samplePosts.filter((p) => p.communityId === community.id);
  const members = sampleProfiles.filter((p) =>
    p.joinedCommunityIds.includes(community.id)
  );

  return (
    <AppShell
      title={community.name}
      subtitle={`${community.category} · ${community.memberCount} members`}
    >
      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="violet">{community.category}</Badge>
            <Badge variant="outline">
              <Lock className="h-3 w-3" />
              {community.privacy}
            </Badge>
            {community.collegeName ? (
              <Badge variant="indigo">{community.collegeName}</Badge>
            ) : null}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-200">
            {community.description}
          </p>

          <div className="mt-5 grid gap-5 border-t border-slate-800/80 pt-5 md:grid-cols-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Community Rules
              </h2>
              <ul className="mt-2.5 space-y-2 text-xs text-slate-300">
                {community.rules.map((rule) => (
                  <li key={rule} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-indigo-400" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <Shield className="h-3.5 w-3.5" />
                Moderators
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {community.moderatorNames.map((mod) => (
                  <Badge key={mod} variant="emerald">
                    {mod}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <section className="space-y-3">
          <h2 className="text-base font-semibold text-white">Community Posts</h2>
          {communityPosts.length > 0 ? (
            <div className="space-y-4">
              {communityPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No posts in this community yet"
              description="Start a discussion once database-backed posting is enabled in Milestone 2."
            />
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-semibold text-white">Sample Members</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {members.map((member) => (
              <ProfileCard key={member.id} profile={member} />
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
