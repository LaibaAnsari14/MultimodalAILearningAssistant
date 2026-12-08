"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BadgeCheck, Ban, KeyRound, Pencil, Plus, Users } from "lucide-react";

import adminService from "@/services/adminService";
import useAsyncData from "@/hooks/useAsyncData";

import Card from "@/components/ui/Card";
import ErrorState from "@/components/ui/ErrorState";
import FilterInput from "@/components/ui/FilterInput";
import SegmentedTabs from "@/components/ui/SegmentedTabs";
import TextField from "@/components/form/TextField";
import SelectField from "@/components/form/SelectField";
import {
  AdminHeader,
  AdminPage,
  Button,
  EmptyState,
  FilterSelect,
  Modal,
  Notice,
  Skeleton,
  StatusChip,
  formatDateTime,
} from "@/components/admin/AdminUI";

const ROLES = [
  { id: "student", label: "Students" },
  { id: "teacher", label: "Teachers" },
  { id: "admin", label: "Admins" },
];
const ROLE_NOUN = { student: "student", teacher: "teacher", admin: "admin" };
const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
];
const SEMESTERS = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `Semester ${i + 1}` }));
const ROLL_RE = /^\d{4}-ARID-\d{3,5}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const fetchDepartments = () => adminService.listDepartments();

/** Debounced copy of a value (for search-as-you-type). */
function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

const emptyForm = (role) => ({
  role,
  name: "",
  email: "",
  password: "",
  rollNumber: "",
  employeeId: "",
  deptId: "",
  semester: "",
  section: "",
  designation: "",
});

const fromUser = (u) => ({
  role: u.role,
  name: u.name ?? "",
  email: u.email ?? "",
  password: "",
  rollNumber: u.rollNumber ?? "",
  employeeId: u.employeeId ?? "",
  deptId: u.department?.id ?? "",
  semester: u.semester ? String(u.semester) : "",
  section: u.section ?? "",
  designation: u.designation ?? "",
});

function validate(form, creating) {
  if (form.name.trim().length < 2) return "Enter the full name.";
  if (!EMAIL_RE.test(form.email.trim())) return "Enter a valid email address.";
  if (creating && form.password && form.password.length < 8) return "Use a password of at least 8 characters, or leave it empty.";
  if (form.role === "student") {
    if (creating && !ROLL_RE.test(form.rollNumber.trim())) return "Enter the ARID number in the format 2023-ARID-1259.";
    if (!form.semester || !form.section.trim()) return "Choose the student's semester and section.";
  }
  if (form.role === "teacher" && creating && !form.employeeId.trim()) return "Enter the teacher's employee ID.";
  return "";
}

/** Create / edit form. Fields depend on the role. */
function UserFormModal({ open, user, role, departments, onClose, onSaved }) {
  const creating = !user;
  const [form, setForm] = useState(() => (user ? fromUser(user) : emptyForm(role)));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null); // {name, password}

  useEffect(() => {
    if (!open) return;
    setForm(user ? fromUser(user) : emptyForm(role));
    setError("");
    setCreated(null);
  }, [open, user, role]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e?.target ? e.target.value : e }));

  const submit = async (e) => {
    e.preventDefault();
    const problem = validate(form, creating);
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    try {
      if (creating) {
        const res = await adminService.createUser({
          ...form,
          rollNumber: form.rollNumber.trim().toUpperCase(),
          employeeId: form.employeeId.trim().toUpperCase(),
        });
        onSaved();
        setCreated({ name: form.name, email: form.email, password: res.password });
      } else {
        await adminService.updateUser(user.id, {
          name: form.name.trim(),
          email: form.email.trim(),
          deptId: form.role === "admin" ? undefined : form.deptId,
          semester: form.role === "student" ? form.semester : undefined,
          section: form.role === "student" ? form.section.trim() : undefined,
          designation: form.role === "teacher" ? form.designation.trim() : undefined,
        });
        onSaved();
        onClose();
      }
    } catch (err) {
      setError(err.message || "Couldn’t save. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const noun = ROLE_NOUN[form.role];
  const deptOptions = [{ value: "", label: "No department" }, ...departments.map((d) => ({ value: d.id, label: d.name }))];

  if (created) {
    return (
      <Modal open={open} title="Account created" onClose={onClose} footer={<Button onClick={onClose}>Done</Button>}>
        <Notice tone="success">
          {created.name} can now sign in with <span className="font-semibold">{created.email}</span>.
        </Notice>
        {created.password ? (
          <div className="rounded-[12px] bg-curio-canvas px-4 py-3">
            <p className="text-[12px] text-curio-muted">Temporary password (share it with the user)</p>
            <p className="mt-0.5 font-mono text-[18px] font-bold text-curio-ink select-all">{created.password}</p>
          </div>
        ) : (
          <p className="text-[13px] text-curio-muted">The password you entered has been set.</p>
        )}
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      title={creating ? `Add ${noun}` : `Edit ${noun}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="admin-user-form" disabled={busy}>
            {busy ? "Saving…" : creating ? `Create ${noun}` : "Save changes"}
          </Button>
        </>
      }
    >
      <form id="admin-user-form" onSubmit={submit} className="space-y-3.5" noValidate>
        <TextField id="u-name" label="Full name" value={form.name} onChange={set("name")} autoComplete="off" />
        <TextField id="u-email" label="Email" type="email" value={form.email} onChange={set("email")} autoComplete="off" />

        {form.role === "student" &&
          (creating ? (
            <TextField
              id="u-roll"
              label="ARID number"
              placeholder="2023-ARID-1259"
              value={form.rollNumber}
              onChange={set("rollNumber")}
              autoComplete="off"
            />
          ) : (
            <p className="text-[12.5px] text-curio-muted">
              ARID number: <span className="font-semibold text-curio-ink">{form.rollNumber}</span>
            </p>
          ))}
        {form.role === "teacher" &&
          (creating ? (
            <TextField id="u-emp" label="Employee ID" placeholder="BIIT419" value={form.employeeId} onChange={set("employeeId")} autoComplete="off" />
          ) : (
            <p className="text-[12.5px] text-curio-muted">
              Employee ID: <span className="font-semibold text-curio-ink">{form.employeeId}</span>
            </p>
          ))}

        {form.role !== "admin" && (
          <SelectField id="u-dept" label="Department" options={deptOptions} value={form.deptId} onChange={set("deptId")} />
        )}

        {form.role === "student" && (
          <div className="grid grid-cols-2 gap-3">
            <SelectField id="u-sem" label="Semester" placeholder="Choose" options={SEMESTERS} value={form.semester} onChange={set("semester")} />
            <TextField id="u-sec" label="Section" placeholder="A" maxLength={10} value={form.section} onChange={set("section")} />
          </div>
        )}
        {form.role === "teacher" && (
          <TextField
            id="u-desig"
            label="Designation (optional)"
            placeholder="Lecturer"
            value={form.designation}
            onChange={set("designation")}
          />
        )}

        {creating && (
          <div>
            <TextField
              id="u-pass"
              label="Password (optional)"
              type="text"
              placeholder="Leave empty to use the default"
              value={form.password}
              onChange={set("password")}
              autoComplete="new-password"
            />
            <p className="mt-1 text-[11.5px] text-curio-muted">If empty, the account gets the default password Curio@123.</p>
          </div>
        )}

        <Notice>{error}</Notice>
        {/* Lets Enter submit from any field. */}
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  );
}

/** Reset password: optional new password; shows the default when none was given. */
function ResetPasswordModal({ user, onClose }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    setPassword("");
    setError("");
    setResult(null);
  }, [user]);

  const submit = async (e) => {
    e.preventDefault();
    if (password && password.length < 8) return setError("Use a password of at least 8 characters, or leave it empty.");
    setBusy(true);
    setError("");
    try {
      const res = await adminService.resetPassword(user.id, password);
      setResult({ password: res.password });
    } catch (err) {
      setError(err.message || "Couldn’t reset the password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(user)}
      title="Reset password"
      onClose={onClose}
      footer={
        result ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" form="admin-reset-form" disabled={busy}>
              {busy ? "Resetting…" : "Reset password"}
            </Button>
          </>
        )
      }
    >
      {result ? (
        <>
          <Notice tone="success">The password for {user?.name} has been reset.</Notice>
          {result.password ? (
            <div className="rounded-[12px] bg-curio-canvas px-4 py-3">
              <p className="text-[12px] text-curio-muted">New password (share it with the user)</p>
              <p className="mt-0.5 font-mono text-[18px] font-bold text-curio-ink select-all">{result.password}</p>
            </div>
          ) : (
            <p className="text-[13px] text-curio-muted">The password you entered is now active.</p>
          )}
        </>
      ) : (
        <form id="admin-reset-form" onSubmit={submit} className="space-y-3.5" noValidate>
          <p className="text-[13.5px] text-curio-ink">
            Set a new password for <span className="font-semibold">{user?.name}</span> ({user?.email}).
          </p>
          <TextField
            id="reset-pass"
            label="New password (optional)"
            type="text"
            placeholder="Leave empty to use Curio@123"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
          <Notice>{error}</Notice>
        </form>
      )}
    </Modal>
  );
}

function userId(u) {
  return u.role === "student" ? u.rollNumber : u.role === "teacher" ? u.employeeId : u.accessLevel && `${u.accessLevel} access`;
}

function UserRow({ user, busy, onEdit, onToggleStatus, onResetPassword }) {
  const suspended = user.status === "suspended";
  const details = [
    user.department?.name,
    user.role === "student" && user.semester && `Semester ${user.semester}${user.section ? ` · Section ${user.section}` : ""}`,
    user.role === "teacher" && user.designation,
  ].filter(Boolean);

  return (
    <Card as="li" className="px-4 py-3.5 lg:px-5">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-[14.5px] font-bold text-curio-ink">{user.name}</p>
            {userId(user) && (
              <span className="px-2 py-0.5 rounded-[6px] bg-[#E1E3FA] text-curio-primary text-[11.5px] font-semibold">{userId(user)}</span>
            )}
            <StatusChip value={user.status} />
          </div>
          <p className="mt-0.5 text-[12.5px] text-curio-muted break-all">{user.email}</p>
          <p className="mt-0.5 text-[12px] text-curio-muted">
            {details.length > 0 && <>{details.join(" · ")} · </>}
            Last login: {formatDateTime(user.lastLoginAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 md:justify-end">
          <Button variant="secondary" size="sm" icon={Pencil} onClick={() => onEdit(user)}>
            Edit
          </Button>
          <Button variant="secondary" size="sm" icon={KeyRound} onClick={() => onResetPassword(user)}>
            Reset password
          </Button>
          <Button
            variant={suspended ? "ghost" : "dangerGhost"}
            size="sm"
            icon={suspended ? BadgeCheck : Ban}
            disabled={busy}
            onClick={() => onToggleStatus(user)}
          >
            {suspended ? "Activate" : "Suspend"}
          </Button>
        </div>
      </div>
    </Card>
  );
}

/** Admin screen: users — students / teachers / admins with search, status filter and account actions. */
export default function AdminUsersScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const roleParam = params.get("role");
  const role = ROLES.some((r) => r.id === roleParam) ? roleParam : "student";

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const q = useDebounced(query.trim());

  const fetchUsers = useCallback(() => adminService.listUsers({ role, q, status }), [role, q, status]);
  const { data, loading, error, reload } = useAsyncData(fetchUsers);
  const departments = useAsyncData(fetchDepartments);

  const [form, setForm] = useState({ open: false, user: null });
  const [resetUser, setResetUser] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");

  const changeRole = (id) => router.replace(`${pathname}?role=${id}`, { scroll: false });

  const toggleStatus = async (user) => {
    setBusyId(user.id);
    setActionError("");
    try {
      await adminService.updateUser(user.id, { status: user.status === "suspended" ? "active" : "suspended" });
      await reload();
    } catch (err) {
      setActionError(err.message || "Couldn’t change the account status.");
    } finally {
      setBusyId(null);
    }
  };

  const noun = ROLE_NOUN[role];
  const items = data?.items ?? [];

  return (
    <AdminPage>
      <AdminHeader
        title="Users"
        subtitle="Create accounts, update details, suspend access and reset passwords"
        action={
          <Button icon={Plus} onClick={() => setForm({ open: true, user: null })}>
            Add {noun}
          </Button>
        }
      />

      <div className="mt-5 overflow-x-auto">
        <SegmentedTabs tabs={ROLES} value={role} onChange={changeRole} label="User role" />
      </div>

      <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
        <FilterInput
          className="flex-1"
          value={query}
          onChange={setQuery}
          placeholder={role === "student" ? "Search name, email or ARID number" : role === "teacher" ? "Search name, email or employee ID" : "Search name or email"}
        />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} className="sm:w-[190px]" />
      </div>

      {actionError && (
        <div className="mt-3">
          <Notice onClose={() => setActionError("")}>{actionError}</Notice>
        </div>
      )}

      {loading && !data ? (
        <Skeleton heights={[84, 84, 84, 84]} />
      ) : error && !data ? (
        <ErrorState title="Couldn’t load users" message={error.message} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Users}
          title={q || status ? "No matching users" : `No ${noun}s yet`}
          message={q || status ? "Try a different search or status filter." : `Add the first ${noun} to get started.`}
        />
      ) : (
        <>
          <p className={`mt-4 text-[12.5px] text-curio-muted ${loading ? "opacity-60" : ""}`}>
            {data.total > items.length ? `Showing ${items.length} of ${data.total}` : `${data.total} ${data.total === 1 ? noun : `${noun}s`}`}
          </p>
          <ul className={`mt-2 space-y-2.5 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {items.map((u) => (
              <UserRow
                key={u.id}
                user={u}
                busy={busyId === u.id}
                onEdit={(user) => setForm({ open: true, user })}
                onToggleStatus={toggleStatus}
                onResetPassword={setResetUser}
              />
            ))}
          </ul>
        </>
      )}

      <UserFormModal
        open={form.open}
        user={form.user}
        role={role}
        departments={departments.data ?? []}
        onClose={() => setForm({ open: false, user: null })}
        onSaved={reload}
      />
      <ResetPasswordModal user={resetUser} onClose={() => setResetUser(null)} />
    </AdminPage>
  );
}
