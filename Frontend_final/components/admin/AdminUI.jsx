"use client";

import { useEffect, useRef } from "react";
import { CircleAlert, CircleCheck, ShieldCheck, X } from "lucide-react";

import Card from "@/components/ui/Card";

/** Page container shared by every admin screen. */
export function AdminPage({ children, wide = false }) {
  return <div className={`${wide ? "max-w-[1120px]" : "max-w-[1000px]"} mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10`}>{children}</div>;
}

/** Admin title row: shield mark + title (+ subtitle) and an optional action on the right. */
export function AdminHeader({ title, subtitle, action }) {
  return (
    <header className="flex flex-wrap items-start gap-3 motion-safe:animate-fadeIn">
      <ShieldCheck className="mt-1 w-[24px] h-[24px] text-curio-primary flex-shrink-0" strokeWidth={1.8} aria-hidden="true" />
      <div className="flex-1 min-w-[180px]">
        <h1 className="text-[20px] lg:text-[24px] font-bold tracking-tight text-curio-ink">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[12px] lg:text-[13px] text-curio-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

const BUTTON = {
  primary: "bg-curio-primary text-white hover:bg-curio-accent",
  secondary: "bg-white text-curio-ink border border-[#E2E5F0] hover:border-[#C9CDE3] hover:bg-[#F7F8FC]",
  danger: "bg-[#D63A4A] text-white hover:bg-[#BF2F3E]",
  ghost: "text-curio-accent hover:bg-[#E4E6F8]",
  dangerGhost: "text-[#D63A4A] hover:bg-[#FCEBEC]",
};

/** Compact button. variant: primary | secondary | danger | ghost | dangerGhost */
export function Button({ variant = "primary", size = "md", icon: Icon, children, className = "", type = "button", ...props }) {
  const sizing = size === "sm" ? "h-[32px] px-2.5 text-[12.5px] gap-1.5 rounded-[9px]" : "h-[40px] px-4 text-[14px] gap-2 rounded-[12px]";
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-semibold whitespace-nowrap transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${sizing} ${BUTTON[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon className={size === "sm" ? "w-[14px] h-[14px]" : "w-4 h-4"} aria-hidden="true" />}
      {children}
    </button>
  );
}

const CHIPS = {
  active: "bg-[#DDF5EC] text-[#11845B]",
  indexed: "bg-[#DDF5EC] text-[#11845B]",
  public: "bg-[#DDF5EC] text-[#11845B]",
  suspended: "bg-[#FCE4E6] text-[#D63A4A]",
  failed: "bg-[#FCE4E6] text-[#D63A4A]",
  declined: "bg-[#FCE4E6] text-[#D63A4A]",
  pending: "bg-[#FCEFD8] text-[#A0650B]",
  processing: "bg-[#E2E4F7] text-curio-accent",
  pending_approval: "bg-[#FCEFD8] text-[#A0650B]",
};

/** Small status pill. Unknown values get a neutral grey chip. */
export function StatusChip({ value, label }) {
  if (!value) return null;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize whitespace-nowrap ${CHIPS[value] ?? "bg-[#ECEDF3] text-curio-muted"}`}>
      {label ?? String(value).replace(/_/g, " ")}
    </span>
  );
}

/** Inline success / error banner. */
export function Notice({ tone = "error", children, onClose }) {
  if (!children) return null;
  const ok = tone === "success";
  const Icon = ok ? CircleCheck : CircleAlert;
  return (
    <div
      role={ok ? "status" : "alert"}
      className={`flex items-start gap-2.5 rounded-[12px] px-3.5 py-2.5 text-[13px] motion-safe:animate-fadeIn ${
        ok ? "bg-[#DDF5EC] text-[#0E6E4B]" : "bg-[#FCEBEC] text-[#B42C3B]"
      }`}
    >
      <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0">{children}</div>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss" className="p-0.5 rounded hover:bg-black/5">
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Grey pulse blocks while a screen loads. */
export function Skeleton({ heights = [80, 64, 64, 64] }) {
  return (
    <div className="mt-6 space-y-3" aria-busy="true" aria-label="Loading">
      {heights.map((h, i) => (
        <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
      ))}
    </div>
  );
}

/** Centered empty-list message. */
export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <Card className="mt-4 px-6 py-10 text-center">
      {Icon && (
        <span className="mx-auto w-[48px] h-[48px] rounded-[14px] bg-[#E4E6F8] text-curio-accent flex items-center justify-center">
          <Icon className="w-[22px] h-[22px]" aria-hidden="true" />
        </span>
      )}
      <p className="mt-3 text-[15px] font-semibold text-curio-ink">{title}</p>
      {message && <p className="mt-1 text-[13px] text-curio-muted">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}

/** Compact native <select> for filter bars. options: {value, label}[] */
export function FilterSelect({ label, value, onChange, options, className = "" }) {
  return (
    <label className={`h-[46px] lg:h-[50px] flex items-center gap-2 px-3 rounded-[14px] bg-white border border-[#E2E5F0] focus-within:border-curio-accent ${className}`}>
      <span className="text-[12px] text-curio-muted whitespace-nowrap">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 min-w-0 bg-transparent text-[14px] text-curio-ink font-medium outline-none cursor-pointer"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * Basic modal dialog: dimmed backdrop, Escape / backdrop click closes, focus moves into the dialog.
 * Slides up as a bottom sheet on mobile.
 */
export function Modal({ open, title, onClose, children, footer, size = "md" }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && closeRef.current?.();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.querySelector("input, select, textarea, button:not([data-close])")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-[#141747]/40 motion-safe:animate-fadeIn" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${size === "lg" ? "sm:max-w-[620px]" : "sm:max-w-[480px]"} max-h-[92vh] flex flex-col bg-white rounded-t-[20px] sm:rounded-[18px] shadow-xl motion-safe:animate-fadeUp`}
      >
        <div className="flex items-center gap-3 px-5 pt-4 pb-3 border-b border-[#EEF0F6]">
          <h2 className="flex-1 text-[16.5px] font-bold text-curio-ink">{title}</h2>
          <button
            type="button"
            data-close
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full flex items-center justify-center text-curio-muted hover:bg-curio-canvas hover:text-curio-ink"
          >
            <X className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 px-5 py-3.5 border-t border-[#EEF0F6]">{footer}</div>}
      </div>
    </div>
  );
}

/** Confirmation dialog for destructive actions. */
export function ConfirmDialog({ open, title, message, confirmLabel = "Delete", busy, error, onConfirm, onClose }) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Working…" : confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[14px] text-curio-ink">{message}</p>
      <Notice>{error}</Notice>
    </Modal>
  );
}

/** Date-ish value from the API -> "05 Oct 2026" (or "—"). */
export function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/** Date-time value from the API -> "05 Oct 2026, 9:20 AM" (or "Never"). */
export function formatDateTime(value, empty = "Never") {
  if (!value) return empty;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${formatDate(value)}, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}
