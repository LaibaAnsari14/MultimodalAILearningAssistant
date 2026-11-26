"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleCheck, KeyRound, LoaderCircle } from "lucide-react";

import ROUTES from "@/config/routes";
import { inter } from "@/lib/fonts";
import { resetPassword } from "@/services/passwordResetService";

import PageHeader from "@/components/ui/PageHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import PasswordField from "@/components/form/PasswordField";

/** Screen: choose a new password from a reset link (?token=...). */
export default function ResetPasswordScreen() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | saving | done
  const [formError, setFormError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (password.length < 8) next.password = "Use at least 8 characters.";
    if (confirm !== password) next.confirm = "Passwords don’t match.";
    setErrors(next);
    if (Object.keys(next).length || !token) return;
    setStatus("saving");
    setFormError("");
    try {
      await resetPassword({ token, password });
      setStatus("done");
    } catch (err) {
      setFormError(err.message || "Couldn’t reset your password.");
      setStatus("idle");
    }
  };

  return (
    <div className={`${inter.className} min-h-screen w-full bg-curio-canvas text-curio-ink flex justify-center px-6`}>
      <div className="w-full max-w-[420px] pt-6 lg:pt-10">
        <PageHeader title="Reset password" fallbackHref={ROUTES.signIn} />
        <div className="mt-10 w-[58px] h-[58px] rounded-[16px] bg-[#E2E4F7] flex items-center justify-center">
          <KeyRound className="w-[24px] h-[24px] text-curio-accent" strokeWidth={1.6} aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-[24px] lg:text-[28px] font-bold tracking-tight">Choose a new password</h1>

        {!token ? (
          <p className="mt-3 text-[14px] text-curio-muted">
            This reset link is incomplete. Request a new one from{" "}
            <Link href={ROUTES.forgotPassword} className="font-semibold text-curio-accent hover:underline">
              Forgot password
            </Link>
            .
          </p>
        ) : status === "done" ? (
          <div className="mt-5 rounded-[16px] border border-[#A8DFC9] bg-[#DDF3EC] px-4 py-4">
            <p className="flex items-center gap-2 text-[15px] text-[#13866A]">
              <CircleCheck className="w-5 h-5" aria-hidden="true" /> Password updated
            </p>
            <Link href={ROUTES.signIn} className="mt-2 inline-block text-[13.5px] font-semibold text-curio-accent hover:underline">
              Sign in with your new password →
            </Link>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="mt-6 space-y-5">
            <PasswordField id="new-password" label="New password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} autoComplete="new-password" />
            <PasswordField id="confirm-password" label="Confirm password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} autoComplete="new-password" />
            {formError && (
              <p role="alert" className="text-[13px] text-red-500">
                {formError}
              </p>
            )}
            <PrimaryButton type="submit" disabled={status === "saving"} className="inline-flex items-center justify-center gap-2 lg:h-[52px]">
              {status === "saving" && <LoaderCircle className="w-[18px] h-[18px] animate-spin" aria-hidden="true" />}
              Update password
            </PrimaryButton>
          </form>
        )}
      </div>
    </div>
  );
}
