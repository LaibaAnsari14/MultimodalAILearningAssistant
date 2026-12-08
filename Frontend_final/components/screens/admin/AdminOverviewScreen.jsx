"use client";

import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  FileStack,
  GraduationCap,
  Ban,
  MessageSquareText,
  ShieldAlert,
  UserCog,
  Users,
} from "lucide-react";

import ROUTES from "@/config/routes";
import adminService from "@/services/adminService";
import useAsyncData from "@/hooks/useAsyncData";
import { tone as getTone } from "@/lib/tones";

import Card from "@/components/ui/Card";
import ErrorState from "@/components/ui/ErrorState";
import SectionCard from "@/components/ui/SectionCard";
import ListRow from "@/components/ui/ListRow";
import { AdminHeader, AdminPage, Skeleton, StatusChip, formatDateTime } from "@/components/admin/AdminUI";

const fetchOverview = () => adminService.getOverview();

const QUICK_LINKS = [
  { label: "Users", hint: "Students, teachers and admins", href: ROUTES.admin.users(), icon: Users, tone: "indigo" },
  { label: "Courses", hint: "Offerings, sections and teachers", href: ROUTES.admin.courses, icon: BookOpen, tone: "cyan" },
  { label: "Sessions", hint: "Semesters and the active term", href: ROUTES.admin.sessions, icon: CalendarDays, tone: "teal" },
  { label: "Materials", hint: "Every upload and its status", href: ROUTES.admin.materials, icon: FileStack, tone: "amber" },
  { label: "Exam coverage", hint: "Common topics per course", href: ROUTES.admin.exam(), icon: GraduationCap, tone: "green" },
];

function Stat({ icon: Icon, tone, label, value, hint, href }) {
  const body = (
    <Card className={`h-full px-4 py-3.5 ${href ? "transition-all hover:-translate-y-0.5 hover:shadow-md" : ""}`}>
      <span className={`w-[34px] h-[34px] rounded-[10px] flex items-center justify-center ${getTone(tone).tile}`}>
        <Icon className="w-[17px] h-[17px]" strokeWidth={1.9} aria-hidden="true" />
      </span>
      <p className="mt-2.5 text-[22px] lg:text-[26px] font-bold leading-none text-curio-ink">{value}</p>
      <p className="mt-1 text-[12.5px] font-semibold text-curio-ink">{label}</p>
      {hint && <p className="text-[11.5px] text-curio-muted">{hint}</p>}
    </Card>
  );
  return href ? (
    <Link href={href} className="block rounded-[16px] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent">
      {body}
    </Link>
  ) : (
    body
  );
}

/** Admin screen: overview — active session, exam period, counts, recent uploads, quick links. */
export default function AdminOverviewScreen() {
  const { data, loading, error, reload } = useAsyncData(fetchOverview);

  return (
    <AdminPage>
      <AdminHeader title="Admin overview" subtitle="Manage the people, courses and materials of CurioCortex" />

      {loading && !data ? (
        <Skeleton heights={[96, 110, 110, 220]} />
      ) : error && !data ? (
        <ErrorState title="Couldn’t load the overview" message={error.message} onRetry={reload} />
      ) : (
        <>
          <Card className="mt-5 px-4 py-4 lg:px-5 flex flex-wrap items-center gap-x-6 gap-y-3 motion-safe:animate-fadeUp">
            {data.session ? (
              <>
                <div className="flex-1 min-w-[200px]">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-curio-muted">Active session</p>
                  <p className="mt-0.5 text-[17px] lg:text-[19px] font-bold text-curio-ink">{data.session.term || data.session.name}</p>
                  <p className="text-[12.5px] text-curio-muted">
                    {data.session.currentWeek
                      ? `Week ${data.session.currentWeek} of ${data.session.totalWeeks}`
                      : "Week information unavailable"}
                    {data.session.term && data.session.name !== data.session.term && ` · ${data.session.name}`}
                  </p>
                </div>
                {data.examPeriod && (
                  <div className="rounded-[12px] bg-[#E2E4F7] px-3.5 py-2">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-curio-accent">Current exam period</p>
                    <p className="text-[14px] font-semibold text-curio-ink">
                      {data.examPeriod.label} · weeks {data.examPeriod.fromWeek}–{data.examPeriod.toWeek}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex flex-wrap items-center gap-3">
                <ShieldAlert className="w-5 h-5 text-[#B7791F]" aria-hidden="true" />
                <p className="flex-1 text-[14px] text-curio-ink">No session is active. Create and activate one to start the term.</p>
                <Link href={ROUTES.admin.sessions} className="text-[13px] font-bold text-curio-accent hover:underline">
                  Go to sessions
                </Link>
              </div>
            )}
          </Card>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <Stat icon={Users} tone="indigo" label="Students" value={data.counts.students} href={ROUTES.admin.users("student")} />
            <Stat icon={UserCog} tone="cyan" label="Teachers" value={data.counts.teachers} href={ROUTES.admin.users("teacher")} />
            <Stat
              icon={BookOpen}
              tone="teal"
              label="Courses"
              value={data.counts.courses}
              hint={`${data.counts.sections} ${data.counts.sections === 1 ? "section" : "sections"}`}
              href={ROUTES.admin.courses}
            />
            <Stat
              icon={FileStack}
              tone="amber"
              label="Materials"
              value={data.counts.materials}
              hint={`${data.counts.indexed} indexed · ${data.counts.processing} processing`}
              href={ROUTES.admin.materials}
            />
            <Stat
              icon={ShieldAlert}
              tone="danger"
              label="Failed uploads"
              value={data.counts.failed}
              hint={`${data.counts.pendingReviews} awaiting teacher review`}
              href={ROUTES.admin.materials}
            />
            <Stat icon={Ban} tone="rose" label="Suspended accounts" value={data.counts.suspended} />
            <Stat icon={MessageSquareText} tone="indigo" label="Tutor questions" value={data.counts.tutorQuestionsWeek} hint="Last 7 days" />
            <Stat icon={GraduationCap} tone="green" label="Quizzes taken" value={data.counts.quizzesWeek} hint="Last 7 days" />
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <SectionCard title="Recent uploads" action={{ label: "See all", href: ROUTES.admin.materials }}>
              {data.recentMaterials.length === 0 ? (
                <p className="px-1.5 py-4 text-[13px] text-curio-muted">Nothing has been uploaded yet.</p>
              ) : (
                <ul className="divide-y divide-[#EEF0F6]">
                  {data.recentMaterials.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 px-1.5 py-2.5">
                      <div className="flex-1 min-w-0">
                        <p className="text-[13.5px] font-semibold text-curio-ink truncate">{m.title}</p>
                        <p className="text-[11.5px] text-curio-muted truncate">
                          {[m.courseCode, m.uploader && `${m.uploader} (${m.uploaderRole})`, formatDateTime(m.uploadedAt, "")]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <StatusChip value={m.status} />
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard title="Quick links">
              {QUICK_LINKS.map((q) => (
                <ListRow key={q.label} href={q.href} icon={q.icon} tone={q.tone} title={q.label} subtitle={q.hint} />
              ))}
            </SectionCard>
          </div>
        </>
      )}
    </AdminPage>
  );
}
