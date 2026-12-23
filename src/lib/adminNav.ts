import { MapPinned, CreditCard, Fuel, Compass,
  Bell,
  BadgeCheck,
  PencilLine,
  Calendar,
  FileBarChart,
  Flag,
  Gift,
  FolderOpen,
  HelpCircle,
  History,
  Home,
  LayoutDashboard,
  List,
  Megaphone,
  Radio,
  Search as SearchIcon,
  ShieldAlert,
  Star,
  Tag,
  Upload,
  Users, Inbox, Sparkles, Store,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavItem = {
  label: string;
  path: string;
  icon: LucideIcon;
  /** Hidden inside the native app shell. */
  webOnly?: boolean;
};

export type NavGroup = {
  label: string;
  icon: LucideIcon;
  /** Section page a nested URL belongs to, used for mobile header titles. */
  path?: string;
  children: NavItem[];
};

export type NavEntry = NavItem | NavGroup;

export const isNavGroup = (entry: NavEntry): entry is NavGroup =>
  "children" in entry;

const userNavItems: NavItem[] = [
  { label: "App Users", path: "/admin/users", icon: Users },
  { label: "Reported Users", path: "/admin/user-reports", icon: Flag },
  { label: "Moderated Users", path: "/admin/moderated-users", icon: ShieldAlert },
];

const eventNavItems: NavItem[] = [
  { label: "Upcoming Events", path: "/admin/events/upcoming", icon: Calendar },
  { label: "Past Events", path: "/admin/events/past", icon: Calendar },
  { label: "Recurring Events", path: "/admin/events/recurring", icon: Calendar },
  { label: "Event Hosts", path: "/admin/event-hosts", icon: Users },
];

const specialNavItems: NavItem[] = [
  { label: "Active Specials", path: "/admin/specials/active", icon: Tag },
  { label: "Past Specials", path: "/admin/specials/past", icon: Tag },
];

const occasionNavItems: NavItem[] = [
  { label: "Active Occasions", path: "/admin/occasions/upcoming", icon: Gift },
  { label: "Past Occasions", path: "/admin/occasions/past", icon: Gift },
];

const appContentNavItems: NavItem[] = [
  { label: "Homepage", path: "/admin/homepage", icon: Home },
  { label: "Search Suggestions", path: "/admin/search-suggested", icon: SearchIcon },
  { label: "App Store", path: "/admin/app-store", icon: Star },
  { label: "Tourists Corner", path: "/admin/tourists-corner", icon: MapPinned },
  { label: "FAQs", path: "/admin/faqs", icon: HelpCircle },
];

const notificationNavItems: NavItem[] = [
  { label: "Send App Update", path: "/admin/app-updates", icon: Megaphone },
  { label: "Past App Updates", path: "/admin/app-updates/past", icon: History },
  { label: "Notification Settings", path: "/admin/notifications", icon: Bell },
];

const essentialsNavItems: NavItem[] = [
  { label: "ATMs", path: "/admin/atms", icon: CreditCard },
  { label: "Fuel Stations", path: "/admin/fuel-stations", icon: Fuel },
];

const businessNavItems: NavItem[] = [
  { label: "Claims", path: "/admin/claims", icon: BadgeCheck, webOnly: true },
  { label: "Listing Edits", path: "/admin/listing-edits", icon: PencilLine, webOnly: true },
  { label: "Submissions", path: "/admin/submissions", icon: Inbox, webOnly: true },
  { label: "Featuring", path: "/admin/featuring", icon: Sparkles, webOnly: true },
  { label: "Payments", path: "/admin/payments", icon: CreditCard, webOnly: true },
];

export const adminNavEntries: NavEntry[] = [
  { label: "Dashboard", path: "/admin", icon: LayoutDashboard },
  { label: "App Content", icon: FolderOpen, children: appContentNavItems },
  { label: "Users", icon: Users, children: userNavItems },
  { label: "Categories", path: "/admin/categories", icon: FolderOpen },
  { label: "Listings", path: "/admin/listings", icon: List },
  { label: "Essentials", icon: Compass, children: essentialsNavItems },
  { label: "Businesses", icon: Store, children: businessNavItems },
  { label: "Events", path: "/admin/events", icon: Calendar, children: eventNavItems },
  { label: "Specials", path: "/admin/specials", icon: Tag, children: specialNavItems },
  { label: "Occasions", path: "/admin/occasions", icon: Gift, children: occasionNavItems },
  { label: "Local Channels", path: "/admin/local-channels", icon: Radio },
  {
    label: "Updates & Notifications",
    icon: Megaphone,
    children: notificationNavItems,
  },
  { label: "Admin Reports", path: "/admin/reports", icon: FileBarChart },
  { label: "Import CSV", path: "/admin/import", icon: Upload },
];

export const adminNavGroups: NavGroup[] = adminNavEntries.filter(isNavGroup);

// Every path the sidebar knows about, plus each group's own section page so a
// nested URL (e.g. /admin/events/import) still resolves to its section title.
export const allAdminNavItems: NavItem[] = adminNavEntries.flatMap(
  (entry): NavItem[] =>
    isNavGroup(entry)
      ? [
          ...(entry.path ? [{ label: entry.label, path: entry.path, icon: entry.icon }] : []),
          ...entry.children,
        ]
      : [entry],
);

export const navGroupActive = (group: NavGroup, pathname: string) =>
  (group.path ? pathname === group.path : false) ||
  group.children.some((child) => pathname === child.path);

/** Sidebar entries for this device: web-only items drop out inside the native app. */
export const visibleAdminNavEntries = (native: boolean): NavEntry[] =>
  native
    ? adminNavEntries.flatMap((e): NavEntry[] => {
        if (!isNavGroup(e)) return e.webOnly ? [] : [e];
        const children = e.children.filter((c) => !c.webOnly);
        return children.length ? [{ ...e, children }] : [];
      })
    : adminNavEntries;
