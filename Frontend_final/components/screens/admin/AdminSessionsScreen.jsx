"use client";

import { useState } from "react";
import { CalendarDays, CircleCheck, Plus } from "lucide-react";

import adminService from "@/services/adminService";
import useAsyncData from "@/hooks/useAsyncData";

import Card from "@/components/ui/Card";
import ErrorState from "@/components/ui/ErrorState";
import TextField from "@/components/form/TextField";
import Checkbox from "@/components/form/Checkbox";
import { AdminHeader, AdminPage, Button, EmptyState, Notice, Skeleton, formatDate } from "@/components/admin/AdminUI";

const fetchSessions = () => adminService.listSessions();
const EMPTY = { name: "", startDate: "", endDate: "", activate: true };

function CreateSessionCard({ onCancel, onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setError("Enter the session name, e.g. Fall 2026.");
    if (!form.startDate || !form.endDate) return setError("Choose the start and end dates.");
    if (form.endDate <= form.startDate) return setError("The end date must be after the start date.");
    setBusy(true);
    setError("");
    try {
      await adminService.createSession({ ...form, name: form.name.trim() });
      onCreated(form.name.trim());
    } catch (err) {
      setError(err.message || "Couldn’t create the session.");
      setBusy(false);
    }
  };

  return (
    <Card className="mt-4 px-4 py-4 lg:px-5 motion-safe:animate-fadeUp">
      <form onSubmit={submit} noValidate className="space-y-3.5">
        <h2 className="text-[15.5px] font-bold text-curio-ink">New session</h2>
        <TextField id="sess-name" label="Name" placeholder="Fall 2026" value={form.name} onChange={set("name")} autoComplete="off" />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField id="sess-start" label="Start date" type="date" value={form.startDate} onChange={set("startDate")} />
          <TextField id="sess-end" label="End date" type="date" value={form.endDate} onChange={set("endDate")} />
        </div>
        <Checkbox
          checked={form.activate}
          onChange={(activate) => setForm((f) => ({ ...f, activate }))}
          label="Make this the active session (the current one will be deactivated)"
        />
        <Notice>{error}</Notice>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create session"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

/** Admin screen: sessions (semesters) — list, create, and choose the active one. */
export default function AdminSessionsScreen() {
  const { data, loading, error, reload } = useAsyncData(fetchSessions);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState({ tone: "success", text: "" });

  const activate = async (s) => {
    setBusyId(s.id);
    setNotice({ tone: "success", text: "" });
    try {
      await adminService.activateSession(s.id);
      setNotice({ tone: "success", text: `${s.name} is now the active session.` });
      await reload();
    } catch (err) {
      setNotice({ tone: "error", text: err.message || "Couldn’t activate the session." });
    } finally {
      setBusyId(null);
    }
  };

  const sessions = data ?? [];

  return (
    <AdminPage>
      <AdminHeader
        title="Sessions"
        subtitle="Only the active session’s courses, weeks and exams are shown to students and teachers"
        action={
          !creating && (
            <Button icon={Plus} onClick={() => setCreating(true)}>
              New session
            </Button>
          )
        }
      />

      {creating && (
        <CreateSessionCard
          onCancel={() => setCreating(false)}
          onCreated={(name) => {
            setCreating(false);
            setNotice({ tone: "success", text: `Session ${name} was created.` });
            reload();
          }}
        />
      )}

      {notice.text && (
        <div className="mt-4">
          <Notice tone={notice.tone} onClose={() => setNotice({ tone: "success", text: "" })}>
            {notice.text}
          </Notice>
        </div>
      )}

      {loading && !data ? (
        <Skeleton heights={[84, 84, 84]} />
      ) : error && !data ? (
        <ErrorState title="Couldn’t load sessions" message={error.message} onRetry={reload} />
      ) : sessions.length === 0 ? (
        !creating && (
          <EmptyState
            icon={CalendarDays}
            title="No sessions yet"
            message="Create the first session (semester) to start offering courses."
            action={
              <Button icon={Plus} onClick={() => setCreating(true)}>
                New session
              </Button>
            }
          />
        )
      ) : (
        <ul className="mt-4 space-y-2.5">
          {sessions.map((s) => (
            <Card
              as="li"
              key={s.id}
              className={`px-4 py-3.5 lg:px-5 flex flex-wrap items-center gap-x-4 gap-y-2.5 ${s.active ? "ring-2 ring-curio-accent/30" : ""}`}
            >
              <span
                className={`w-[40px] h-[40px] rounded-[12px] flex items-center justify-center flex-shrink-0 ${
                  s.active ? "bg-[#DDF5EC] text-[#11845B]" : "bg-[#E4E6F8] text-curio-accent"
                }`}
              >
                <CalendarDays className="w-[19px] h-[19px]" aria-hidden="true" />
              </span>
              <div className="flex-1 min-w-[200px]">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[15px] font-bold text-curio-ink">{s.name}</p>
                  {s.term && s.term !== s.name && <span className="text-[12.5px] text-curio-muted">{s.term}</span>}
                  {s.active && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DDF5EC] text-[#11845B] text-[11px] font-semibold">
                      <CircleCheck className="w-3 h-3" aria-hidden="true" />
                      Active
                    </span>
                  )}
                </div>
                <p className="text-[12.5px] text-curio-muted">
                  {formatDate(s.startDate)} – {formatDate(s.endDate)}
                  {s.currentWeek && s.totalWeeks ? ` · Week ${s.currentWeek} of ${s.totalWeeks}` : s.totalWeeks ? ` · ${s.totalWeeks} weeks` : ""}
                </p>
              </div>
              {!s.active && (
                <Button variant="secondary" size="sm" disabled={busyId !== null} onClick={() => activate(s)}>
                  {busyId === s.id ? "Activating…" : "Make active"}
                </Button>
              )}
            </Card>
          ))}
        </ul>
      )}
    </AdminPage>
  );
}
