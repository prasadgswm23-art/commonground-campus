export interface NavItem {
  label: string;
  href: string;
  icon:
    | "home"
    | "compass"
    | "building"
    | "users"
    | "calendar"
    | "briefcase"
    | "message"
    | "user"
    | "bell"
    | "settings";
  mobilePrimary?: boolean;
}

/**
 * Central brand and navigation configuration.
 * Change `name`, `tagline`, or `shortName` here to rebrand the entire platform.
 */
export const siteConfig = {
  name: "CommonGround",
  shortName: "CG",
  tagline: "Discover your campus, classmates, and communities.",
  description:
    "A student-first social discovery and college community network structured around colleges, departments, courses, talents, events, and shared goals.",
  prototypeNotice:
    "Milestone 1 Prototype — Interactive sample data. Real authentication and database persistence will be connected in Milestone 2.",
  navItems: [
    { label: "Home", href: "/feed", icon: "home", mobilePrimary: true },
    { label: "Discover People", href: "/discover", icon: "compass", mobilePrimary: true },
    { label: "Colleges", href: "/colleges", icon: "building", mobilePrimary: true },
    { label: "Communities", href: "/communities", icon: "users", mobilePrimary: true },
    { label: "Events", href: "/events", icon: "calendar" },
    { label: "Opportunities", href: "/opportunities", icon: "briefcase" },
    { label: "Messages", href: "/messages", icon: "message" },
    { label: "My Profile", href: "/profile", icon: "user", mobilePrimary: true },
    { label: "Notifications", href: "/notifications", icon: "bell" },
    { label: "Settings", href: "/settings", icon: "settings" },
  ] satisfies NavItem[],
};
