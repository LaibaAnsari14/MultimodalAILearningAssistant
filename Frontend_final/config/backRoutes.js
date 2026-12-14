/**
 * Flow-based back navigation.
 *
 * The in-app Back button does NOT replay browser history. It always goes to the
 * screen's parent in the app flow, so jumping sideways (sidebar, drawer, tab bar,
 * search, notifications) never makes Back return to an unrelated screen.
 *
 *   e.g. Create quiz -> (sidebar) Tutor -> Back  =>  Home   (not Create quiz)
 *
 * Context carried in the URL (?course=, ?material=, ?tab=) keeps the flow intact:
 *   Material viewer -> "Generate quiz" (/practice/quiz?material=X) -> Back => Material viewer
 *
 * Screens whose parent depends on loaded data (e.g. a material's course) pass an
 * explicit `backHref` to PageHeader, which takes precedence over this map.
 */
import ROUTES from "./routes";

const seg = (s) => decodeURIComponent(s);

/**
 * Ordered rules: first match wins. `to` receives the regex match and the URLSearchParams.
 * @type {{ re: RegExp, to: (m: RegExpMatchArray, q: URLSearchParams) => string }[]}
 */
const RULES = [
  // ---- Public / auth ----
  { re: /^\/forgot-password$/, to: () => ROUTES.signIn },
  { re: /^\/reset-password$/, to: () => ROUTES.signIn },
  { re: /^\/sign-in$/, to: () => ROUTES.onboarding },

  // ---- Student: courses & materials ----
  { re: /^\/courses\/([^/]+)\/materials$/, to: () => ROUTES.materials }, // Materials tab owns this screen
  { re: /^\/courses\/([^/]+)$/, to: () => ROUTES.materials },
  { re: /^\/materials\/([^/]+)$/, to: () => ROUTES.materials }, // viewer passes its course via backHref
  {
    re: /^\/upload$/,
    to: (_, q) => (q.get("course") ? ROUTES.courseMaterials(q.get("course")) : ROUTES.materials),
  },

  // ---- Student: practice flows ----
  { re: /^\/practice\/quiz\/([^/]+)\/review$/, to: (m) => ROUTES.quizResults(seg(m[1])) },
  { re: /^\/practice\/quiz\/([^/]+)\/results$/, to: () => ROUTES.practice },
  { re: /^\/practice\/quiz\/([^/]+)$/, to: () => ROUTES.practice },
  { re: /^\/practice\/flashcards\/([^/]+)$/, to: () => ROUTES.practice },
  { re: /^\/practice\/summary\/([^/]+)$/, to: () => ROUTES.practice },
  {
    // Generators: back to where the flow started (material, course), else the Practice hub.
    re: /^\/practice\/(quiz|summary|flashcards)$/,
    to: (_, q) =>
      q.get("material")
        ? ROUTES.material(q.get("material"))
        : q.get("course")
          ? ROUTES.course(q.get("course"))
          : ROUTES.practice,
  },

  // ---- Student: exam prep ----
  { re: /^\/exam-prep\/summary\/([^/]+)$/, to: () => ROUTES.examPrep() }, // screen passes course/exam via backHref

  // ---- Student: top-level screens (tabs, drawer, header icons) -> Home ----
  {
    re: /^\/(materials|tutor|practice|progress|bookmarks|exam-prep|notifications|search|profile|settings)$/,
    to: () => ROUTES.home,
  },

  // ---- Teacher ----
  { re: /^\/teacher\/profile\/edit$/, to: () => ROUTES.teacher.profile },
  { re: /^\/teacher\/upload$/, to: () => ROUTES.teacher.materials() },
  { re: /^\/teacher\/materials\/([^/]+)$/, to: () => ROUTES.teacher.materials() },
  { re: /^\/teacher\/reviews\/([^/]+)$/, to: () => ROUTES.teacher.materials("requests") },
  { re: /^\/teacher\/.+$/, to: () => ROUTES.teacher.home },

  // ---- Admin ----
  { re: /^\/admin\/sections\/([^/]+)$/, to: () => ROUTES.admin.courses },
  { re: /^\/admin\/.+$/, to: () => ROUTES.admin.home },
];

/**
 * Parent screen of `pathname` in the app flow.
 * @param {string} pathname - e.g. "/practice/quiz"
 * @param {URLSearchParams|string} [search] - current query string
 * @returns {string} route to navigate to on Back
 */
export function parentRoute(pathname, search = "") {
  const q = search instanceof URLSearchParams ? search : new URLSearchParams(search);
  const path = pathname.replace(/\/+$/, "") || "/";
  for (const rule of RULES) {
    const m = path.match(rule.re);
    if (m) return rule.to(m, q);
  }
  if (path.startsWith("/teacher")) return ROUTES.teacher.home;
  if (path.startsWith("/admin")) return ROUTES.admin.home;
  return ROUTES.home;
}

export default parentRoute;
