export type UserRole = "student" | "faculty" | "college_admin" | "platform_admin";
export type ProfileVisibility = "public" | "college_only" | "private";
export type MessagingPermission = "everyone" | "followers" | "college_only" | "none";

export interface Achievement {
  title: string;
  description: string;
  year: string;
}

export interface UserProfile {
  id: string;
  username: string;
  fullName: string;
  displayName: string;
  avatarInitials: string;
  avatarTone: string;
  avatarUrl?: string | null;
  isSample?: boolean;
  bio: string;
  role: UserRole;
  isVerifiedFaculty?: boolean;
  affiliationStatus: "Verified Student" | "Verified Faculty" | "College Admin" | "Member";
  collegeId: string;
  collegeName: string;
  collegeShortName: string;
  departmentId: string;
  departmentName: string;
  course: string;
  academicYear: string;
  city: string;
  hometown?: string;
  showHometown: boolean;
  languages: string[];
  showLanguages: boolean;
  interests: string[];
  talents: string[];
  goals: string[];
  achievements: Achievement[];
  followersCount: number;
  followingCount: number;
  joinedCommunityIds: string[];
  attendingEventIds: string[];
  profileVisibility: ProfileVisibility;
  messagingPermission: MessagingPermission;
}

export interface Department {
  id: string;
  collegeId: string;
  name: string;
  code: string;
  description: string;
  studentCount: number;
}

export interface College {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  city: string;
  state: string;
  description: string;
  studentCount: number;
  communityCount: number;
  isVerified: boolean;
  accentColor: string;
  departments: Department[];
}

export type CommunityCategory =
  | "College"
  | "Department"
  | "Course & Year"
  | "Talent"
  | "Interest"
  | "Cultural & Language"
  | "Sports & Fitness"
  | "Professional & Career";

export interface Community {
  id: string;
  slug: string;
  name: string;
  category: CommunityCategory;
  description: string;
  collegeName?: string;
  memberCount: number;
  privacy: "Public" | "College Only" | "Private";
  rules: string[];
  moderatorNames: string[];
  isJoined?: boolean;
}

export type PostType =
  | "update"
  | "photo"
  | "achievement"
  | "talent"
  | "question"
  | "official";

export interface Post {
  id: string;
  authorId: string;
  author?: UserProfile;
  collegeId: string;
  departmentId?: string;
  communityId?: string;
  communityName?: string;
  postType: PostType;
  isOfficial?: boolean;
  content: string;
  imageUrl?: string | null;
  imageLabel?: string;
  isSample?: boolean;
  createdAt: string;
  likesCount: number;
  commentsCount: number;
  likedByMe?: boolean;
  reportedByMe?: boolean;
}

export interface CampusEvent {
  id: string;
  title: string;
  description: string;
  organizerName: string;
  collegeName: string;
  communityName?: string;
  dateLabel: string;
  timeLabel: string;
  venue: string;
  isOnline: boolean;
  visibility: "Public" | "College Only";
  interestedCount: number;
  attendingCount: number;
}

export type OpportunityCategory =
  | "Internship"
  | "Hackathon"
  | "Project"
  | "Competition"
  | "Startup Team"
  | "Freelance"
  | "Volunteering"
  | "Talent Audition";

export interface Opportunity {
  id: string;
  title: string;
  category: OpportunityCategory;
  postedBy: string;
  collegeName: string;
  location: string;
  deadline: string;
  description: string;
  tags: string[];
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timeAgo: string;
  category: "follow" | "reaction" | "official" | "community";
  unread: boolean;
}

export interface MessageThread {
  id: string;
  participantName: string;
  participantHandle: string;
  participantCollege: string;
  participantInitials: string;
  lastMessage: string;
  timeAgo: string;
  unread: boolean;
  messages: {
    id: string;
    sender: "me" | "them";
    text: string;
    time: string;
  }[];
}
