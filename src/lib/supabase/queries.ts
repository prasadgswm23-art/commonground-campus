import type {
  MessagingPermission,
  Post,
  PostType,
  ProfileVisibility,
  UserProfile,
  UserRole,
} from "@/types/domain";

export interface DbCollege {
  id: string;
  slug: string;
  name: string;
  short_name: string;
  city: string;
  state: string;
  description: string;
  is_verified: boolean;
}

export interface DbDepartment {
  id: string;
  college_id: string;
  name: string;
  code: string;
  description: string;
}

export interface DbProfileRow {
  id: string;
  username: string;
  full_name: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  college_id: string | null;
  department_id: string | null;
  course: string;
  academic_year: string;
  city: string;
  hometown: string | null;
  show_hometown: boolean;
  languages: string[];
  show_languages: boolean;
  interests: string[];
  talents: string[];
  goals: string[];
  profile_visibility: ProfileVisibility;
  messaging_permission: MessagingPermission;
  role: UserRole;
  affiliation_status: "Member" | "Verified Student" | "Verified Faculty" | "College Admin";
  colleges?: {
    id: string;
    name: string;
    short_name: string;
  } | null;
  departments?: {
    id: string;
    name: string;
  } | null;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CG";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function mapDbProfileToUserProfile(
  row: DbProfileRow,
  counts?: { followers: number; following: number }
): UserProfile {
  const name = row.display_name || row.full_name || row.username;
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name || name,
    displayName: name,
    avatarInitials: getInitials(name),
    avatarTone: "from-indigo-500 to-violet-600",
    avatarUrl: row.avatar_url,
    isSample: false,
    bio: row.bio || "Student on Cupid.",
    role: row.role,
    isVerifiedFaculty: row.role === "faculty" && row.affiliation_status === "Verified Faculty",
    affiliationStatus: row.affiliation_status,
    collegeId: row.college_id ?? "",
    collegeName: row.colleges?.name ?? "Select your college",
    collegeShortName: row.colleges?.short_name ?? "Campus",
    departmentId: row.department_id ?? "",
    departmentName: row.departments?.name ?? "Department not set",
    course: row.course || "Course not set",
    academicYear: row.academic_year || "1st Year",
    city: row.city || "City not set",
    hometown: row.hometown ?? undefined,
    showHometown: row.show_hometown,
    languages: row.languages ?? [],
    showLanguages: row.show_languages,
    interests: row.interests ?? [],
    talents: row.talents ?? [],
    goals: row.goals ?? [],
    achievements: [],
    followersCount: counts?.followers ?? 0,
    followingCount: counts?.following ?? 0,
    joinedCommunityIds: [],
    attendingEventIds: [],
    profileVisibility: row.profile_visibility,
    messagingPermission: row.messaging_permission,
  };
}

export interface DbPostRow {
  id: string;
  author_id: string;
  college_id: string | null;
  department_id: string | null;
  post_type: PostType;
  content: string;
  image_url: string | null;
  is_official: boolean;
  created_at: string;
  profiles?: DbProfileRow | DbProfileRow[] | null;
  post_likes?: { user_id: string }[] | null;
  post_comments?: { id: string }[] | null;
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString();
}

export function mapDbPostToPost(
  row: DbPostRow,
  currentUserId?: string | null,
  reportedPostIds?: Set<string>
): Post {
  const rawAuthor = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  const author = rawAuthor ? mapDbProfileToUserProfile(rawAuthor) : undefined;
  const likes = row.post_likes ?? [];
  const comments = row.post_comments ?? [];

  return {
    id: row.id,
    authorId: row.author_id,
    author,
    collegeId: row.college_id ?? author?.collegeId ?? "",
    departmentId: row.department_id ?? author?.departmentId ?? undefined,
    postType: row.post_type,
    isOfficial: row.is_official,
    content: row.content,
    imageUrl: row.image_url,
    isSample: false,
    createdAt: formatRelativeTime(row.created_at),
    likesCount: likes.length,
    commentsCount: comments.length,
    likedByMe: Boolean(currentUserId && likes.some((l) => l.user_id === currentUserId)),
    reportedByMe: Boolean(reportedPostIds?.has(row.id)),
  };
}
