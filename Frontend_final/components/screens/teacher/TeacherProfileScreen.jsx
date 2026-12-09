"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

import ROUTES from "@/config/routes";
import teacherService from "@/services/teacherService";
import authService from "@/services/authService";
import useAsyncData from "@/hooks/useAsyncData";

import Card from "@/components/ui/Card";
import AvatarEditor from "@/components/profile/AvatarEditor";
import ListRow from "@/components/ui/ListRow";
import ErrorState from "@/components/ui/ErrorState";
import TeacherTopBar from "@/components/teacher/TeacherTopBar";

const fetchProfile = () => teacherService.getProfile();

/**
 * Teacher screen 07: Teacher profile — identity, teaching activity, assigned
 * courses & sections. Settings shows account actions (sign out).
 */
export default function TeacherProfileScreen() {
  const router = useRouter();
  const { data: p, loading, error, reload } = useAsyncData(fetchProfile);

  const signOut = async () => {
    await authService.signOut();
    router.replace(ROUTES.afterSignOut);
  };

  return (
    <div className="max-w-[860px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <TeacherTopBar title="Teacher profile" titleClassName="text-curio-ink" />

      {loading && !p ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[150, 48, 90, 200].map((h, i) => (
            <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error && !p ? (
        <ErrorState title="Couldn’t load your profile" message={error.message} onRetry={reload} />
      ) : (
        <>
          <Card className="mt-5 px-4 py-4 lg:px-5 motion-safe:animate-fadeUp">
            <div className="flex items-center gap-4">
              <AvatarEditor name={p.fullName} src={p.avatarUrl} className="w-[56px] h-[56px] lg:w-[64px] lg:h-[64px] text-[18px]" />
              <div className="min-w-0">
                <p className="text-[19px] lg:text-[21px] font-bold text-curio-ink">{p.fullName}</p>
                <p className="text-[11.5px] text-curio-muted">{[p.designation, p.department].filter(Boolean).join(" • ")}</p>
              </div>
            </div>
            <p className="mt-3 text-[12.5px] text-curio-ink">Department of {p.department}</p>
            <p className="text-[12.5px] text-curio-ink">Institutional ID: {p.employeeId}</p>
            <p className="mt-2 text-[12px] text-curio-muted">{p.contactEmail}</p>
            {p.phone && <p className="text-[12px] text-curio-muted">{p.phone}</p>}
            {p.bio && <p className="mt-2 text-[12.5px] text-curio-ink/80">{p.bio}</p>}
          </Card>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <a
              href="#account"
              className="h-[48px] inline-flex items-center justify-center rounded-[14px] border border-curio-primary/70 bg-white text-curio-primary text-[15px] font-semibold transition-colors hover:bg-[#F1F2FC]"
            >
              Settings
            </a>
            <button
              type="button"
              onClick={() => router.push(ROUTES.teacher.editProfile)}
              className="h-[48px] rounded-[14px] bg-curio-primary text-white text-[15px] font-semibold transition-colors hover:bg-curio-accent"
            >
              Edit profile
            </button>
          </div>

          <h2 className="mt-5 text-[16px] font-bold text-curio-ink">Teaching activity{p.term ? ` • ${p.term}` : ""}</h2>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {[
              { label: "Courses", value: p.coursesCount },
              { label: "Sections", value: p.sectionsCount },
            ].map((s) => (
              <div key={s.label} className="rounded-[14px] bg-[#E1E4EF] px-4 py-3">
                <p className="text-[22px] font-bold text-curio-primary">{s.value}</p>
                <p className="text-[11.5px] text-curio-muted">{s.label}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-5 text-[16px] font-bold text-curio-ink">Assigned courses & sections</h2>
          <div className="mt-2 space-y-2.5">
            {p.courses.map((c) => (
              <Card key={c.offeredId} className="px-2 py-1.5">
                <ListRow
                  href={ROUTES.teacher.tracker(c.sections[0]?.allocationId)}
                  title={`${c.code} • ${c.abbreviation}`}
                  subtitle={`${c.sections.map((s) => `Section ${s.section}`).join(" • ")} · Semester ${c.semester}`}
                  titleClassName="text-[14.5px] font-bold text-curio-ink"
                />
              </Card>
            ))}
          </div>

          <section id="account" className="mt-6">
            <h2 className="text-[16px] font-bold text-curio-ink">Account</h2>
            <Card className="mt-2 px-2 py-1.5">
              <ListRow
                onClick={signOut}
                icon={LogOut}
                tone="danger"
                title="Log out"
                subtitle={p.email}
                titleClassName="text-[14.5px] font-semibold text-[#D63A4A]"
                className="hover:!bg-[#FCEBEC]"
              />
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
