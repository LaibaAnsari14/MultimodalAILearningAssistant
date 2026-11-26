"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, User } from "lucide-react";

import ROUTES from "@/config/routes";
import { inter } from "@/lib/fonts";
import useSignInForm from "@/hooks/useSignInForm";

import AppLogo from "@/components/ui/AppLogo";
import PrimaryButton from "@/components/ui/PrimaryButton";
import TextField from "@/components/form/TextField";
import PasswordField from "@/components/form/PasswordField";

/**
 * Screen 05: Sign in – "Welcome back" (web view)
 *
 * Presentational only: form state lives in useSignInForm, auth in authService.
 */
export default function SignInScreen() {
  const router = useRouter();
  const { bind, handleSubmit, submitting, formError } = useSignInForm({
    onSuccess: (user) => router.replace(ROUTES.homeFor(user?.role)),
  });

  return (
    <div
      className={`${inter.className} min-h-screen w-full bg-curio-canvas text-curio-ink flex items-center justify-center px-6 py-12`}
    >
      <main className="w-full max-w-[342px] md:max-w-[420px]">
        <div className="flex justify-center motion-safe:animate-scaleIn">
          <AppLogo
            priority
            className="w-[84px] h-[84px] lg:w-[96px] lg:h-[96px] rounded-[18px] lg:rounded-[22px] shadow-[0_10px_30px_-12px_rgba(47,49,146,0.45)] transition-transform duration-300 hover:scale-105 hover:-rotate-3"
          />
        </div>

        <h1
          className="mt-[18px] lg:mt-6 text-[28px] lg:text-[34px] leading-tight font-bold tracking-tight motion-safe:animate-fadeUp"
          style={{ animationDelay: "100ms" }}
        >
          Welcome back
        </h1>
        <p
          className="mt-3 text-[15px] lg:text-[16px] leading-[22px] text-curio-muted motion-safe:animate-fadeUp"
          style={{ animationDelay: "170ms" }}
        >
          Continue with your university learning companion.
        </p>

        <form
          noValidate
          onSubmit={handleSubmit}
          className="mt-6 lg:mt-8 motion-safe:animate-fadeUp"
          style={{ animationDelay: "240ms" }}
        >
          <TextField
            id="email"
            label="ARID Email"
            icon={User}
            type="email"
            autoComplete="username"
            inputMode="email"
            placeholder="2023-arid-1259@biit.edu.pk"
            {...bind("email")}
          />

          <div className="mt-5">
            <PasswordField
              id="password"
              label="Password"
              autoComplete="current-password"
              placeholder="••••••••••"
              {...bind("password")}
            />
          </div>

          <div className="mt-3.5 flex justify-end">
            <Link
              href={ROUTES.forgotPassword}
              className="text-[11.5px] lg:text-[13px] font-bold text-curio-accent rounded transition-colors hover:text-curio-primary hover:underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
            >
              Forgot password?
            </Link>
          </div>

          {formError && (
            <p role="alert" className="mt-4 text-[13px] text-red-500 motion-safe:animate-fadeIn">
              {formError}
            </p>
          )}

          <PrimaryButton
            type="submit"
            disabled={submitting}
            className="group mt-5 inline-flex items-center justify-center gap-2.5 lg:h-[52px]"
          >
            {submitting ? (
              <LoaderCircle className="w-[18px] h-[18px] animate-spin" strokeWidth={2} aria-hidden="true" />
            ) : (
              <ArrowRight
                className="w-[18px] h-[18px] transition-transform duration-200 group-hover:translate-x-1"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
            {submitting ? "Signing in..." : "Sign in"}
          </PrimaryButton>
        </form>
      </main>
    </div>
  );
}
