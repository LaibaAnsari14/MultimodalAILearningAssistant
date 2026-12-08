"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, UserMinus, UserPlus, Users } from "lucide-react";

import ROUTES from "@/config/routes";
import adminService from "@/services/adminService";
import useAsyncData from "@/hooks/useAsyncData";

import Card from "@/components/ui/Card";
import ErrorState from "@/components/ui/ErrorState";
import FilterInput from "@/components/ui/FilterInput";
import { AdminPage, Button, ConfirmDialog, EmptyState, Notice, Skeleton, StatusChip, formatDate } from "@/components/admin/AdminUI";

const RESULT_GROUPS = [
  { key: "added", label: "Enrolled", chip: "bg-[#DDF5EC] text-[#11845B]" },
  { key: "alreadyEnrolled", label: "Already in this section", chip: "bg-[#E2E4F7] text-curio-accent" },
  { key: "inOtherSection", label: "Already in another section of this course", chip: "bg-[#FCEFD8] text-[#A0650B]" },
  { key: "notFound", label: "No student with this ARID number", chip: "bg-[#FCE4E6] text-[#D63A4A]" },
];

function EnrolResult({ result, onClose }) {
  const groups = RESULT_GROUPS.filter((g) => result[g.key]?.length);
  return (
    <div className="mt-3 rounded-[12px] border border-[#E6E8F2] bg-[#F7F8FC] px-3.5 py-3 motion-safe:animate-fadeIn">
      <div className="flex items-center gap-2">
        <p className="flex-1 text-[13px] font-semibold text-curio-ink">
          {result.added.length} of{" "}
          {result.added.length + result.alreadyEnrolled.length + result.inOtherSection.length + result.notFound.length} ARID numbers enrolled
        </p>
        <button type="button" onClick={onClose} className="text-[12px] font-semibold text-curio-accent hover:underline">
          Dismiss
        </button>
      </div>
      {groups.length === 0 && <p className="mt-1 text-[12.5px] text-curio-muted">No ARID numbers were found in the text.</p>}
      {groups.map((g) => (
        <div key={g.key} className="mt-2.5">
          <p className="text-[12px] text-curio-muted">
            {g.label} ({result[g.key].length})
          </p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {result[g.key].map((roll) => (
              <li key={roll} className={`px-2 py-0.5 rounded-[6px] text-[11.5px] font-semibold font-mono ${g.chip}`}>
                {roll}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Admin screen: one section — header, enrolled students (with remove) and bulk enrolment by ARID number. */
export default function AdminSectionScreen({ allocationId }) {
  const fetchSection = useCallback(() => adminService.getSection(allocationId), [allocationId]);
  const { data, loading, error, reload } = useAsyncData(fetchSection);

  const [rolls, setRolls] = useState("");
  const [enrolling, setEnrolling] = useState(false);
  const [enrolError, setEnrolError] = useState("");
  const [result, setResult] = useState(null);

  const [filter, setFilter] = useState("");
  const [removing, setRemoving] = useState(null);
  const [removeState, setRemoveState] = useState({ busy: false, error: "" });

  const students = useMemo(() => {
    const term = filter.trim().toLowerCase();
    return (data?.students ?? []).filter((s) => !term || `${s.name} ${s.rollNumber} ${s.email}`.toLowerCase().includes(term));
  }, [data, filter]);

  const enrol = async (e) => {
    e.preventDefault();
    if (!rolls.trim()) return setEnrolError("Paste at least one ARID number.");
    setEnrolling(true);
    setEnrolError("");
    try {
      const res = await adminService.enrolStudents(allocationId, rolls);
      setResult(res);
      // Keep the ones that need attention in the box so they can be corrected.
      setRolls(res.notFound.join("\n"));
      if (res.added.length) reload();
    } catch (err) {
      setEnrolError(err.message || "Couldn’t enrol the students.");
    } finally {
      setEnrolling(false);
    }
  };

  const confirmRemove = async () => {
    setRemoveState({ busy: true, error: "" });
    try {
      await adminService.unenrolStudent(allocationId, removing.id);
      setRemoving(null);
      setRemoveState({ busy: false, error: "" });
      reload();
    } catch (err) {
      setRemoveState({ busy: false, error: err.message || "Couldn’t remove the student." });
    }
  };

  const s = data?.section;

  return (
    <AdminPage>
      <Link
        href={ROUTES.admin.courses}
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-curio-accent rounded hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Courses
      </Link>

      {loading && !data ? (
        <Skeleton heights={[110, 180, 72, 72, 72]} />
      ) : error && !data ? (
        <ErrorState title="Couldn’t load this section" message={error.message} onRetry={reload} />
      ) : (
        <>
          <Card className="mt-3 px-4 py-4 lg:px-5 flex items-center gap-4 motion-safe:animate-fadeUp">
            <span className="w-[52px] h-[52px] rounded-[14px] bg-[#E4E6F8] text-curio-primary text-[20px] font-bold flex items-center justify-center flex-shrink-0">
              {s.section}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[12.5px] font-bold text-curio-accent">{s.courseCode}</p>
              <h1 className="text-[18px] lg:text-[22px] font-bold tracking-tight text-curio-ink">{s.courseName}</h1>
              <p className="text-[12.5px] text-curio-muted">
                {s.department} · Semester {s.semester} · Section {s.section} · {s.teacher}
              </p>
            </div>
          </Card>

          <Card className="mt-4 px-4 py-4 lg:px-5">
            <form onSubmit={enrol} noValidate>
              <label htmlFor="enrol-rolls" className="flex items-center gap-2 text-[14.5px] font-bold text-curio-ink">
                <UserPlus className="w-[18px] h-[18px] text-curio-accent" aria-hidden="true" />
                Enrol students
              </label>
              <p className="mt-0.5 text-[12px] text-curio-muted">Paste ARID numbers separated by commas or new lines, e.g. 2023-ARID-1259.</p>
              <textarea
                id="enrol-rolls"
                rows={4}
                value={rolls}
                onChange={(e) => setRolls(e.target.value)}
                placeholder={"2023-ARID-1259\n2023-ARID-1260, 2023-ARID-1261"}
                className="mt-2 w-full rounded-[12px] border border-[#E2E5F0] bg-white px-3.5 py-2.5 font-mono text-[13.5px] text-curio-ink placeholder:text-curio-muted outline-none transition-all hover:border-[#C9CDE3] focus:border-curio-accent focus:ring-[3px] focus:ring-curio-accent/15"
              />
              {enrolError && (
                <div className="mt-2">
                  <Notice>{enrolError}</Notice>
                </div>
              )}
              <div className="mt-2.5 flex justify-end">
                <Button type="submit" icon={UserPlus} disabled={enrolling}>
                  {enrolling ? "Enrolling…" : "Enrol"}
                </Button>
              </div>
            </form>
            {result && <EnrolResult result={result} onClose={() => setResult(null)} />}
          </Card>

          <div className="mt-6 flex flex-wrap items-end gap-3">
            <h2 className="flex-1 text-[17px] lg:text-[19px] font-bold text-curio-ink">
              Enrolled students <span className="text-curio-muted font-semibold">({data.students.length})</span>
            </h2>
          </div>

          {data.students.length === 0 ? (
            <EmptyState icon={Users} title="No students enrolled yet" message="Use the form above to enrol students by ARID number." />
          ) : (
            <>
              <FilterInput className="mt-3" value={filter} onChange={setFilter} placeholder="Search name, ARID number or email" />
              {students.length === 0 ? (
                <p className="mt-4 text-[13.5px] text-curio-muted">No enrolled student matches “{filter}”.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {students.map((st) => (
                    <Card as="li" key={st.id} className="px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                      <div className="flex-1 min-w-[200px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[14px] font-semibold text-curio-ink">{st.name}</p>
                          <span className="px-2 py-0.5 rounded-[6px] bg-[#E1E3FA] text-curio-primary text-[11.5px] font-semibold">
                            {st.rollNumber}
                          </span>
                          {st.status !== "active" && <StatusChip value={st.status} />}
                        </div>
                        <p className="text-[12px] text-curio-muted break-all">
                          {st.email} · Enrolled {formatDate(st.enrolledAt)}
                        </p>
                      </div>
                      <Button
                        variant="dangerGhost"
                        size="sm"
                        icon={UserMinus}
                        onClick={() => {
                          setRemoveState({ busy: false, error: "" });
                          setRemoving(st);
                        }}
                      >
                        Remove
                      </Button>
                    </Card>
                  ))}
                </ul>
              )}
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title="Remove student?"
        message={removing && `${removing.name} (${removing.rollNumber}) will be removed from this section.`}
        confirmLabel="Remove"
        busy={removeState.busy}
        error={removeState.error}
        onConfirm={confirmRemove}
        onClose={() => setRemoving(null)}
      />
    </AdminPage>
  );
}
