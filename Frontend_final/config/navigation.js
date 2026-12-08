/**
 * Navigation + quick-action definitions for the signed-in app.
 * Icons are lucide components; routes come from config/routes.js.
 */

import {
  AlignLeft,
  BookOpen,
  Bookmark,
  Brain,
  CalendarDays,
  ChartLine,
  CircleHelp,
  CloudUpload,
  FileStack,
  Files,
  GraduationCap,
  House,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  MessageCircle,
  Settings,
  User,
  Users,
} from "lucide-react";
import ROUTES from "./routes";

/**
 * Main sections: bottom tab bar (mobile) / sidebar (desktop).
 * `activeOn` = extra path patterns that also highlight the tab.
 */
export const MAIN_NAV = [
  { id: "home", label: "Home", href: ROUTES.home, icon: House },
  {
    id: "materials",
    label: "Materials",
    href: ROUTES.materials,
    icon: Files,
    activeOn: [/^\/upload/, /^\/courses\/[^/]+\/materials/],
  },
  { id: "tutor", label: "Tutor", href: ROUTES.tutor, icon: MessageCircle },
  { id: "practice", label: "Practice", href: ROUTES.practice, icon: Brain },
  { id: "progress", label: "Progress", href: ROUTES.progress, icon: ChartLine },
];

/**
 * Teacher side: bottom tab bar (mobile) / sidebar (desktop).
 * `mobile: false` items appear only in the desktop sidebar (the bottom bar keeps 4-5 tabs).
 */
export const TEACHER_NAV = [
  { id: "dashboard", label: "Dashboard", href: ROUTES.teacher.home, icon: LayoutGrid, exact: true },
  { id: "tracker", label: "Tracker", href: ROUTES.teacher.tracker(), icon: ListChecks },
  {
    id: "uploads",
    label: "Uploads",
    href: ROUTES.teacher.materials(),
    icon: CloudUpload,
    activeOn: [/^\/teacher\/upload/, /^\/teacher\/reviews/],
  },
  { id: "exam", label: "Exam", href: ROUTES.teacher.exam(), icon: GraduationCap },
  { id: "students", label: "Students", href: ROUTES.teacher.students(), icon: Users, mobile: false },
  { id: "profile", label: "Profile", href: ROUTES.teacher.profile, icon: User, activeOn: [/^\/teacher\/settings/] },
];

/** Admin side: same shell as the teacher side. */
export const ADMIN_NAV = [
  { id: "overview", label: "Overview", href: ROUTES.admin.home, icon: LayoutDashboard, exact: true },
  { id: "users", label: "Users", href: ROUTES.admin.users(), icon: Users },
  { id: "courses", label: "Courses", href: ROUTES.admin.courses, icon: BookOpen, activeOn: [/^\/admin\/sections/] },
  { id: "sessions", label: "Sessions", href: ROUTES.admin.sessions, icon: CalendarDays, mobile: false },
  { id: "materials", label: "Materials", href: ROUTES.admin.materials, icon: FileStack },
  { id: "exam", label: "Exam", href: ROUTES.admin.exam(), icon: GraduationCap },
];

/** Full-height "focus" screens that hide the mobile bottom tab bar. */
export const HIDE_BOTTOM_NAV_ON = [ROUTES.notifications, ROUTES.search];

/**
 * Side menu (drawer). `expandable: "courses"` renders the student's courses
 * (from profileService) as a sub-list.
 */
export const DRAWER_PRIMARY = [
  { id: "dashboard", label: "Dashboard", href: ROUTES.home, icon: LayoutDashboard },
  { id: "courses", label: "Courses", icon: BookOpen, expandable: "courses" },
  { id: "bookmarks", label: "Bookmarks", href: ROUTES.bookmarks, icon: Bookmark },
  { id: "progress", label: "Progress", href: ROUTES.progress, icon: ChartLine },
  { id: "exam-prep", label: "Exam Preparation", href: ROUTES.examPrep(), icon: GraduationCap },
];

export const DRAWER_SECONDARY = [
  { id: "profile", label: "Profile", href: ROUTES.profile, icon: User },
  { id: "settings", label: "Settings", href: ROUTES.settings, icon: Settings },
];

/** Dashboard quick actions. `tone` maps to colour styles in QuickActions.jsx. */
export const QUICK_ACTIONS = [
  { id: "upload", label: "Upload", href: ROUTES.upload, icon: CloudUpload, tone: "cyan" },
  { id: "summary", label: "Summary", href: ROUTES.summary(), icon: AlignLeft, tone: "teal" },
  { id: "quiz", label: "Quiz", href: ROUTES.quiz(), icon: CircleHelp, tone: "amber" },
  { id: "flashcards", label: "Flashcards", href: ROUTES.flashcards(), icon: Layers, tone: "rose" },
];

/** Per-material actions in the "..." menu on Recent materials. */
export const MATERIAL_ACTIONS = [
  { id: "open", label: "Open", href: (m) => ROUTES.material(m.id) },
  { id: "summary", label: "Summarize", href: (m) => ROUTES.summary(m.id) },
  { id: "quiz", label: "Generate quiz", href: (m) => ROUTES.quiz(m.id) },
  { id: "flashcards", label: "Make flashcards", href: (m) => ROUTES.flashcards(m.id) },
];
