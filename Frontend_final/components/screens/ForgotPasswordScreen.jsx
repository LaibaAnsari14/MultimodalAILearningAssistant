"use client";

import { BadgeCheck, KeyRound, LoaderCircle, Send } from "lucide-react";

import ROUTES from "@/config/routes";
import { inter } from "@/lib/fonts";
import usePasswordResetForm from "@/hooks/usePasswordResetForm";

import BackButton from "@/components/ui/BackButton";
import PrimaryButton from "@/components/ui/PrimaryButton";
import TextField from "@/components/form/TextField";
import ResetLinkSentNotice from "@/components/auth/ResetLinkSentNotice";

/**
 * Screen 06: Reset password – "Forgot your password?" (web view)
 *
 * Presentational only: state lives in usePasswordResetForm,
 * the request in passwordResetService.
 */
export default function ForgotPasswordScreen() {
  const { bind, handleSubmit, resend, submitting, formError, result, resendIn, resendInFormatted } =
    usePasswordResetForm();

  return (
    <div
      className={`${inter.className} min-h-screen w-full bg-curio-canvas text-curio-ink flex flex-col items-center px-6`}
    >
      <div className="w-full max-w-[342px] md:max-w-[420px] flex-1 flex flex-col">
        {/* Header */}
        <header className="pt-6 lg:pt-10 flex items-center gap-3.5 motion-safe:animate-fadeIn">
          <BackButton href={ROUTES.signIn} label="Back to sign in" />
          <h2 className="text-[20px] lg:text-[22px] font-semibold tracking-tight">Reset password</h2>
        </header>

        <main className="flex-1 flex flex-col justify-center py-10">
          <div className="w-[58px] h-[58px] lg:w-[64px] lg:h-[64px] rounded-[16px] bg-[#E2E4F7] flex items-center justify-center motion-safe:animate-scaleIn">
            <KeyRound className="w-[24px] h-[24px] text-curio-accent" strokeWidth={1.6} aria-hidden="true" />
          </div>

          <h1
            className="mt-[22px] text-[24px] lg:text-[30px] leading-tight font-bold tracking-tight motion-safe:animate-fadeUp"
            style={{ animationDelay: "100ms" }}
          >
            Forgot your password?
          </h1>
          <p
            className="mt-2.5 text-[14.5px] lg:text-[16px] leading-[22px] lg:leading-[24px] text-curio-muted motion-safe:animate-fadeUp"
            style={{ animationDelay: "170ms" }}
          >
            Enter your ARID number. We’ll send a secure reset link to your registered university email.
          </p>

          <form
            noValidate
            onSubmit={handleSubmit}
            className="mt-6 lg:mt-8 motion-safe:animate-fadeUp"
            style={{ animationDelay: "240ms" }}
          >
            <TextField
              id="aridNumber"
              label="ARID number"
              icon={BadgeCheck}
              autoComplete="username"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="2023-ARID-1259"
              {...bind()}
            />

            {formError && (
              <p role="alert" className="mt-4 text-[13px] text-red-500 motion-safe:animate-fadeIn">
                {formError}
              </p>
            )}

            <PrimaryButton
              type="submit"
              disabled={submitting}
              className="group mt-[22px] inline-flex items-center justify-center gap-2.5 lg:h-[52px]"
            >
              {submitting ? (
                <LoaderCircle className="w-[18px] h-[18px] animate-spin" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Send
                  className="w-[17px] h-[17px] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              )}
              {submitting ? "Sending..." : "Send reset link"}
            </PrimaryButton>
          </form>
        </main>

        {/* Confirmation (bottom of screen, as in the design) */}
        <div className="pb-6 lg:pb-10 min-h-[1px]">
          {result && (
            <ResetLinkSentNotice
              maskedEmail={result.maskedEmail}
              expiresInMinutes={result.expiresInMinutes}
              resendIn={resendIn}
              resendInFormatted={resendInFormatted}
              onResend={resend}
              resending={submitting}
            />
          )}
        </div>
      </div>
    </div>
  );
}
