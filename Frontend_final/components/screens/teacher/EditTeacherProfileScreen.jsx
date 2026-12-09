"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

import ROUTES from "@/config/routes";
import teacherService from "@/services/teacherService";
import useAsyncData from "@/hooks/useAsyncData";

import Card from "@/components/ui/Card";
import AvatarEditor from "@/components/profile/AvatarEditor";
import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/ErrorState";
import TextField from "@/components/form/TextField";

const fetchProfile = () => teacherService.getProfile();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BIO_MAX = 240;

/** Teacher screen 08: Edit teacher profile. Institutional details are read-only. */
export default function EditTeacherProfileScreen() {
  const router = useRouter();
  const { data: p, loading, error, reload } = useAsyncData(fetchProfile);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (p && !form) setForm({ fullName: p.fullName, contactEmail: p.contactEmail, phone: p.phone, bio: p.bio });
  }, [p, form]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = "Enter your full name.";
    if (!EMAIL.test(form.contactEmail.trim())) next.contactEmail = "Enter a valid email address.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    setSaveError("");
    try {
      await teacherService.updateProfile(form);
      router.push(ROUTES.teacher.profile);
    } catch (err) {
      setSaveError(err.message || "Couldn’t save your profile.");
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[760px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Edit teacher profile" fallbackHref={ROUTES.teacher.profile} />

      {loading && !p ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[70, 70, 70, 120].map((h, i) => (
            <div key={i} className="rounded-[16px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error && !p ? (
        <ErrorState title="Couldn’t load your profile" message={error.message} onRetry={reload} />
      ) : form ? (
        <form noValidate onSubmit={save} className="mt-5 space-y-4">
          <div className="flex items-center gap-4">
            <AvatarEditor name={form.fullName || p.fullName} src={p.avatarUrl} className="w-[64px] h-[64px] text-[20px]" />
            <p className="text-[12px] text-curio-muted">JPG, PNG or WebP, up to 5 MB. Your photo is saved right away.</p>
          </div>

          <TextField id="tp-name" label="Full name *" value={form.fullName} onChange={set("fullName")} error={errors.fullName} maxLength={100} />
          <div>
            <TextField id="tp-email" label="Contact email *" type="email" value={form.contactEmail} onChange={set("contactEmail")} error={errors.contactEmail} maxLength={150} />
            {!errors.contactEmail && <p className="mt-1 text-[11px] text-curio-muted">Valid institutional email format.</p>}
          </div>
          <TextField id="tp-phone" label="Phone number" value={form.phone} onChange={set("phone")} maxLength={30} placeholder="+92 300 123 4567" />
          <div>
            <label htmlFor="tp-bio" className="block text-[11.5px] lg:text-[13px] font-medium text-curio-ink">
              Teaching bio
            </label>
            <textarea
              id="tp-bio"
              rows={3}
              value={form.bio}
              onChange={set("bio")}
              maxLength={BIO_MAX}
              className="mt-2 w-full px-3.5 py-3 rounded-[14px] bg-white border border-[#E2E5F0] text-[14.5px] text-curio-ink outline-none resize-y focus:border-curio-accent focus:ring-[3px] focus:ring-curio-accent/15"
            />
            <p className="mt-1 text-[11px] text-curio-muted">
              {form.bio.length} / {BIO_MAX} characters
            </p>
          </div>

          <div>
            <h2 className="text-[16px] font-bold text-curio-ink">Institutional details • Read-only</h2>
            <Card className="mt-2 px-4 py-3 text-[12.5px] text-curio-ink">
              <p>
                {p.employeeId}
                {p.designation ? ` • ${p.designation}` : ""}
              </p>
              <p>Department of {p.department}</p>
              <p className="mt-1 text-curio-muted">
                Assigned: {p.courses.map((c) => `${c.code} ${c.sections.map((s) => s.section).join(" & ")}`).join(" • ")}
              </p>
            </Card>
          </div>

          {saveError && (
            <p role="alert" className="text-[13px] text-red-500">
              {saveError}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push(ROUTES.teacher.profile)}
              className="h-[50px] rounded-[14px] border border-curio-primary/70 bg-white text-curio-primary text-[15px] font-semibold hover:bg-[#F1F2FC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-[50px] inline-flex items-center justify-center gap-2 rounded-[14px] bg-curio-primary text-white text-[15px] font-semibold hover:bg-curio-accent disabled:opacity-60"
            >
              {saving && <LoaderCircle className="w-4 h-4 animate-spin" aria-hidden="true" />}
              Save changes
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
