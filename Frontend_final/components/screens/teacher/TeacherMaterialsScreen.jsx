"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, CloudUpload, Loader2, Trash2 } from "lucide-react";

import ROUTES from "@/config/routes";
import teacherService from "@/services/teacherService";
import useAsyncData from "@/hooks/useAsyncData";

import Card from "@/components/ui/Card";
import FilterInput from "@/components/ui/FilterInput";
import ErrorState from "@/components/ui/ErrorState";
import SegmentedTabs from "@/components/ui/SegmentedTabs";
import MaterialTypeIcon from "@/components/materials/MaterialTypeIcon";
import TeacherTopBar from "@/components/teacher/TeacherTopBar";

const STATUS = {
  indexed: { label: "Ready", className: "bg-[#DDF5EC] text-[#11845B]" },
  processing: { label: "Processing", className: "bg-[#E4E6F8] text-curio-accent" },
  pending: { label: "Queued", className: "bg-[#E4E6F8] text-curio-accent" },
  failed: { label: "Failed", className: "bg-[#FCEBEC] text-[#D63A4A]" },
};

const loadAll = async () => {
  const [uploads, requests] = await Promise.all([teacherService.listUploads(), teacherService.listUploadRequests()]);
  return { uploads, requests };
};

function formatDate(iso) {
  return iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";
}

/**
 * Teacher screen: Uploads — the teacher's own lecture materials (status, week,
 * section; open or delete) and student uploads waiting for review.
 */
export default function TeacherMaterialsScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab = params.get("tab") === "requests" ? "requests" : "mine";

  const fetcher = useCallback(loadAll, []);
  const { data, loading, error, reload } = useAsyncData(fetcher);
  const [filter, setFilter] = useState("");
  const [confirmId, setConfirmId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState("");

  const uploads = useMemo(() => {
    const term = filter.trim().toLowerCase();
    return (data?.uploads ?? []).filter(
      (m) => !term || `${m.title} ${m.course?.code ?? ""} ${m.course?.name ?? ""} week ${m.weekNo ?? ""}`.toLowerCase().includes(term)
    );
  }, [data, filter]);

  const remove = async (id) => {
    setDeletingId(id);
    setActionError("");
    try {
      await teacherService.deleteUpload(id);
      setConfirmId(null);
      await reload();
    } catch (e) {
      setActionError(e.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="max-w-[1000px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <TeacherTopBar title="Uploads" titleClassName="text-curio-ink" />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          tabs={[
            { id: "mine", label: "My materials" },
            { id: "requests", label: `Student requests${data?.requests.length ? ` (${data.requests.length})` : ""}` },
          ]}
          value={tab}
          onChange={(id) => router.replace(`${pathname}${id === "requests" ? "?tab=requests" : ""}`, { scroll: false })}
          label="Uploads"
        />
        <Link
          href={ROUTES.teacher.upload()}
          className="h-[40px] px-4 inline-flex items-center gap-2 rounded-[12px] bg-curio-primary text-white text-[14px] font-semibold transition-colors hover:bg-curio-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
        >
          <CloudUpload className="w-[17px] h-[17px]" aria-hidden="true" />
          Upload material
        </Link>
      </div>

      {loading && !data ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[72px] rounded-[16px] bg-[#E1E4F0] animate-pulse" />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="Couldn’t load your uploads" message={error.message} onRetry={reload} />
      ) : tab === "requests" ? (
        data.requests.length === 0 ? (
          <p className="mt-8 text-center text-[14px] text-curio-muted">No student uploads are waiting for review.</p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {data.requests.map((r) => (
              <li key={r.id}>
                <Link
                  href={ROUTES.teacher.review(r.id)}
                  className="group flex items-center gap-3 px-3.5 py-3 rounded-[16px] bg-white border border-[#E6E8F2] transition-all hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
                >
                  <MaterialTypeIcon type={r.type} />
                  <span className="flex-1 min-w-0">
                    <span className="block text-[14.5px] font-semibold text-curio-ink truncate">{r.title}</span>
                    <span className="block text-[12px] text-curio-muted">
                      {r.uploader?.name} · {formatDate(r.uploaded_at)}
                    </span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#FCEFD8] text-[#A0650B] text-[11px] font-semibold">Review</span>
                  <ChevronRight className="w-4 h-4 text-curio-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : (
        <>
          <FilterInput className="mt-4" value={filter} onChange={setFilter} placeholder="Search by title, course or week" />
          {actionError && (
            <p role="alert" className="mt-3 text-[13px] text-[#D63A4A]">
              {actionError}
            </p>
          )}
          {uploads.length === 0 ? (
            <p className="mt-8 text-center text-[14px] text-curio-muted">
              {filter ? `No uploads match “${filter}”.` : "You haven’t uploaded any material yet."}
            </p>
          ) : (
            <ul className="mt-4 grid gap-2.5 lg:grid-cols-2">
              {uploads.map((m) => {
                const s = STATUS[m.status] ?? STATUS.pending;
                const confirming = confirmId === m.id;
                return (
                  <li key={m.id}>
                    <Card className="px-3.5 py-3">
                      <div className="flex items-center gap-3">
                        <MaterialTypeIcon type={m.type} />
                        <Link href={ROUTES.teacher.processing(m.id)} className="flex-1 min-w-0 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent">
                          <span className="block text-[14.5px] font-semibold text-curio-ink truncate hover:underline">{m.title}</span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-curio-muted">
                            {m.course && <span className="font-semibold">{m.course.code}</span>}
                            {m.weekNo && <span>· Week {m.weekNo}</span>}
                            <span>· {m.section}</span>
                            <span className={`px-2 py-0.5 rounded-full font-semibold ${s.className}`}>
                              {m.status === "processing" ? `${s.label} ${m.progressPercent ?? 0}%` : s.label}
                            </span>
                          </span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setConfirmId(confirming ? null : m.id)}
                          disabled={m.status === "processing"}
                          aria-label={`Delete ${m.title}`}
                          className="w-[36px] h-[36px] rounded-[10px] flex items-center justify-center text-curio-muted hover:text-[#D63A4A] hover:bg-[#FCEBEC] disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
                        >
                          <Trash2 className="w-[17px] h-[17px]" aria-hidden="true" />
                        </button>
                      </div>
                      {m.error && <p className="mt-2 text-[12px] text-[#D63A4A]">{m.error}</p>}
                      {confirming && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-[12px] bg-[#FCEBEC] px-3 py-2">
                          <p className="flex-1 text-[12.5px] text-curio-ink">
                            Delete this material for all students? Their saved summaries of it are removed too.
                          </p>
                          <button
                            type="button"
                            onClick={() => setConfirmId(null)}
                            className="h-[32px] px-3 rounded-[9px] text-[13px] font-semibold text-curio-ink hover:bg-white"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(m.id)}
                            disabled={deletingId === m.id}
                            className="h-[32px] px-3 inline-flex items-center gap-1.5 rounded-[9px] bg-[#D63A4A] text-white text-[13px] font-semibold hover:bg-[#BF2F3E] disabled:opacity-60"
                          >
                            {deletingId === m.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            Delete
                          </button>
                        </div>
                      )}
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
