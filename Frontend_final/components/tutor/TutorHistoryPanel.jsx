"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MessageSquare, Plus, Search, Trash2, X } from "lucide-react";
import { formatDayLabel, formatRelativeTime } from "@/lib/format";

/**
 * Slide-over list of past tutor conversations, grouped by day.
 *
 * @param {boolean} open
 * @param {() => void} onClose
 * @param {{id: string, title: string, course: {id: string, title: string},
 *   scope: {label: string|null}, messageCount: number, updatedAt: string}[]|null} threads - null while loading
 * @param {Error|null} error
 * @param {string|null} activeThreadId
 * @param {(thread) => void} onSelect
 * @param {() => void} onNewChat
 * @param {(threadId: string) => Promise<void>} onDelete
 * @param {() => void} onRetry
 */
export default function TutorHistoryPanel({ open, onClose, threads, error, activeThreadId, onSelect, onNewChat, onDelete, onRetry }) {
  const [query, setQuery] = useState("");
  const [deleting, setDeleting] = useState(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (threads ?? []).filter(
      (t) => !q || t.title.toLowerCase().includes(q) || t.course.title.toLowerCase().includes(q) || (t.scope.label ?? "").toLowerCase().includes(q)
    );
    const now = new Date();
    const out = [];
    for (const t of list) {
      const label = t.updatedAt ? formatDayLabel(new Date(t.updatedAt), now) : "Earlier";
      const group = out.find((g) => g.label === label);
      if (group) group.items.push(t);
      else out.push({ label, items: [t] });
    }
    return out;
  }, [threads, query]);

  const remove = async (thread) => {
    if (!window.confirm(`Delete “${thread.title}”? This can’t be undone.`)) return;
    setDeleting(thread.id);
    try {
      await onDelete(thread.id);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className={`fixed inset-0 z-50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`} aria-hidden={!open}>
      <div className="absolute inset-0 bg-[#1B1D4A]/35" onClick={onClose} />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Conversation history"
        className={`absolute inset-y-0 right-0 w-[360px] max-w-[90vw] bg-white flex flex-col shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2 px-5 pt-6 pb-3">
          <h2 className="flex-1 text-[18px] font-bold text-curio-ink">History</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close history"
            className="w-9 h-9 -mr-1 rounded-[10px] flex items-center justify-center text-curio-muted transition-colors hover:bg-curio-canvas hover:text-curio-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
          >
            <X className="w-[19px] h-[19px]" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 space-y-2.5">
          <button
            type="button"
            onClick={onNewChat}
            className="w-full h-[42px] rounded-[12px] bg-curio-primary text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors hover:bg-curio-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent focus-visible:ring-offset-2"
          >
            <Plus className="w-[18px] h-[18px]" strokeWidth={2.2} aria-hidden="true" />
            New chat
          </button>
          <label className="flex items-center gap-2 h-[40px] px-3 rounded-[12px] bg-curio-canvas text-curio-muted focus-within:ring-2 focus-within:ring-curio-accent">
            <Search className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span className="sr-only">Search conversations</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search conversations"
              className="flex-1 min-w-0 bg-transparent text-[13.5px] text-curio-ink placeholder:text-curio-muted outline-none"
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pt-4 pb-6">
          {error && !threads ? (
            <div className="px-2 text-[13px] text-curio-muted">
              <p className="text-red-500">Couldn’t load your history. {error.message}</p>
              <button type="button" onClick={onRetry} className="mt-2 font-semibold text-curio-primary hover:underline">
                Try again
              </button>
            </div>
          ) : !threads ? (
            <div className="space-y-2 px-2" aria-busy="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-[58px] rounded-[12px] bg-[#E1E4F0] animate-pulse" />
              ))}
            </div>
          ) : groups.length === 0 ? (
            <div className="px-4 pt-8 text-center">
              <MessageSquare className="w-8 h-8 mx-auto text-curio-dot" aria-hidden="true" />
              <p className="mt-2 text-[13.5px] text-curio-muted">{query ? "No conversations match your search." : "No conversations yet. Ask the tutor something to get started."}</p>
            </div>
          ) : (
            groups.map((g) => (
              <section key={g.label} className="mb-3">
                <h3 className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-curio-muted">{g.label}</h3>
                <ul className="space-y-0.5">
                  {g.items.map((t) => {
                    const active = t.id === activeThreadId;
                    return (
                      <li key={t.id} className="group relative">
                        <button
                          type="button"
                          onClick={() => onSelect(t)}
                          aria-current={active ? "true" : undefined}
                          className={`w-full text-left pl-3 pr-10 py-2.5 rounded-[12px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${
                            active ? "bg-curio-canvas" : "hover:bg-curio-canvas/70"
                          }`}
                        >
                          <p className={`text-[13.5px] truncate ${active ? "font-semibold text-curio-primary" : "text-curio-ink"}`}>{t.title}</p>
                          <p className="text-[11.5px] text-curio-muted truncate">
                            {[t.course.title, t.scope.label].filter(Boolean).join(" · ")}
                            {t.updatedAt ? ` · ${formatRelativeTime(new Date(t.updatedAt))}` : ""}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(t)}
                          disabled={deleting === t.id}
                          aria-label={`Delete conversation: ${t.title}`}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-[8px] flex items-center justify-center text-curio-muted opacity-100 lg:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity hover:bg-white hover:text-red-500 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
