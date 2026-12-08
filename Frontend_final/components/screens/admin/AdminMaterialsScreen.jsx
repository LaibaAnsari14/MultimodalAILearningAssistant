"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, FileStack, Trash2 } from "lucide-react";

import adminService from "@/services/adminService";
import useAsyncData from "@/hooks/useAsyncData";
import { formatFileSize } from "@/lib/format";

import Card from "@/components/ui/Card";
import ErrorState from "@/components/ui/ErrorState";
import FilterInput from "@/components/ui/FilterInput";
import MaterialTypeIcon from "@/components/materials/MaterialTypeIcon";
import {
  AdminHeader,
  AdminPage,
  ConfirmDialog,
  EmptyState,
  FilterSelect,
  Notice,
  Skeleton,
  StatusChip,
  formatDateTime,
} from "@/components/admin/AdminUI";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "indexed", label: "Indexed" },
  { value: "failed", label: "Failed" },
];

const VISIBILITY_LABELS = {
  public: "Shared with class",
  pending_approval: "Awaiting teacher review",
  declined: "Declined",
  private: "Private to uploader",
};

function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function MaterialRow({ m, onDelete }) {
  const meta = [
    m.course ? `${m.course.code} · ${m.course.name}` : "No course",
    m.section && (m.section === "All sections" ? m.section : `Section ${m.section}`),
    m.weekNo && `Week ${m.weekNo}`,
  ].filter(Boolean);

  return (
    <Card as="li" className="px-4 py-3.5 lg:px-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1 min-w-0 flex items-start gap-3">
          <MaterialTypeIcon type={m.type} className="w-[40px] h-[40px]" />
          <div className="flex-1 min-w-0">
            <p className="text-[14px] lg:text-[14.5px] font-semibold text-curio-ink break-words">{m.title}</p>
            <p className="text-[12px] text-curio-muted">{meta.join(" · ")}</p>
            <p className="text-[12px] text-curio-muted">
              {m.uploader?.name || "Unknown"}
              {m.uploader?.role && <span className="capitalize"> ({m.uploader.role})</span>} · {formatDateTime(m.uploadedAt, "")}
              {m.sizeBytes ? ` · ${formatFileSize(m.sizeBytes)}` : ""}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <StatusChip value={m.status} />
              {m.visibility && <StatusChip value={m.visibility} label={VISIBILITY_LABELS[m.visibility] ?? m.visibility.replace(/_/g, " ")} />}
            </div>
            {m.status === "failed" && m.error && <p className="mt-1 text-[12px] text-[#B42C3B] break-words">{m.error}</p>}
          </div>
        </div>
        <div className="flex gap-1.5 sm:flex-col sm:items-stretch pl-[52px] sm:pl-0">
          <a
            href={m.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 h-[32px] px-2.5 rounded-[9px] text-[12.5px] font-semibold bg-white text-curio-ink border border-[#E2E5F0] hover:border-[#C9CDE3] hover:bg-[#F7F8FC] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
          >
            <ExternalLink className="w-[14px] h-[14px]" aria-hidden="true" />
            Open
          </a>
          <button
            type="button"
            onClick={() => onDelete(m)}
            className="inline-flex items-center justify-center gap-1.5 h-[32px] px-2.5 rounded-[9px] text-[12.5px] font-semibold text-[#D63A4A] hover:bg-[#FCEBEC] focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
          >
            <Trash2 className="w-[14px] h-[14px]" aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>
    </Card>
  );
}

/** Admin screen: every uploaded material with search, status filter, open and delete. */
export default function AdminMaterialsScreen() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const q = useDebounced(query.trim());

  const fetchMaterials = useCallback(() => adminService.listMaterials({ q, status }), [q, status]);
  const { data, loading, error, reload } = useAsyncData(fetchMaterials);

  const [pending, setPending] = useState(null);
  const [deleteState, setDeleteState] = useState({ busy: false, error: "" });
  const [notice, setNotice] = useState("");

  const confirmDelete = async () => {
    setDeleteState({ busy: true, error: "" });
    try {
      await adminService.deleteMaterial(pending.id);
      setNotice(`“${pending.title}” was deleted.`);
      setPending(null);
      setDeleteState({ busy: false, error: "" });
      reload();
    } catch (err) {
      setDeleteState({ busy: false, error: err.message || "Couldn’t delete the material." });
    }
  };

  const items = data ?? [];

  return (
    <AdminPage>
      <AdminHeader title="Materials" subtitle="Every file uploaded by teachers and students, with its processing status" />

      <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
        <FilterInput className="flex-1" value={query} onChange={setQuery} placeholder="Search title, course or uploader" />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} className="sm:w-[200px]" />
      </div>

      {notice && (
        <div className="mt-3">
          <Notice tone="success" onClose={() => setNotice("")}>
            {notice}
          </Notice>
        </div>
      )}

      {loading && !data ? (
        <Skeleton heights={[96, 96, 96, 96]} />
      ) : error && !data ? (
        <ErrorState title="Couldn’t load materials" message={error.message} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={FileStack}
          title={q || status ? "No matching materials" : "No materials yet"}
          message={q || status ? "Try a different search or status filter." : "Uploads from teachers and students will appear here."}
        />
      ) : (
        <>
          <p className={`mt-4 text-[12.5px] text-curio-muted ${loading ? "opacity-60" : ""}`}>
            {items.length} {items.length === 1 ? "material" : "materials"}
            {items.length >= 200 && " (showing the 200 most recent)"}
          </p>
          <ul className={`mt-2 space-y-2.5 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {items.map((m) => (
              <MaterialRow
                key={m.id}
                m={m}
                onDelete={(mat) => {
                  setDeleteState({ busy: false, error: "" });
                  setPending(mat);
                }}
              />
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={Boolean(pending)}
        title="Delete material?"
        message={
          pending &&
          `“${pending.title}” will be permanently deleted with its file, search index and summaries. Saved quizzes and flashcard decks stay but lose the link. This can’t be undone.`
        }
        busy={deleteState.busy}
        error={deleteState.error}
        onConfirm={confirmDelete}
        onClose={() => setPending(null)}
      />
    </AdminPage>
  );
}
