"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import splashService from "@/services/splashService";
import AppLogo from "@/components/ui/AppLogo";

/**
 * Screen 01: Splash – CurioCortex (web view)
 *
 * Full-viewport navy screen: centered branding, animated loading bar at the
 * bottom. Runs the boot sequence via splashService, then routes onward.
 */
export default function SplashScreen() {
  const router = useRouter();
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("Preparing your study space...");

  useEffect(() => {
    let active = true;

    async function boot() {
      // Backend health check runs alongside the visual loading steps.
      const health = splashService.checkBackendHealth();

      await splashService.prepareStudySpace((value, label) => {
        if (!active) return;
        setProgress(value);
        setStatusMessage(label);
      });
      await health;

      const nextRoute = await splashService.getNextRoute();
      if (active) setTimeout(() => active && router.replace(nextRoute), 400);
    }

    boot();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="relative w-full min-h-screen bg-[#252A78] text-white flex flex-col items-center justify-center select-none overflow-hidden px-6">
      {/* ================= BRANDING ================= */}
      <div className="flex flex-col items-center text-center -mt-16">
        <div className="motion-safe:animate-scaleIn">
          <AppLogo
            priority
            className="w-[82px] h-[82px] md:w-[104px] md:h-[104px] rounded-[22px] md:rounded-[28px] shadow-sm transition-transform duration-300 hover:scale-105 hover:-rotate-3"
          />
        </div>

        <h1
          className="text-[36px] md:text-[52px] font-bold tracking-tight mt-6 md:mt-8 leading-tight motion-safe:animate-fadeUp"
          style={{ animationDelay: "120ms" }}
        >
          CurioCortex
        </h1>

        <div
          className="mt-3.5 space-y-0.5 text-[15.5px] md:text-[18px] leading-[24px] md:leading-[28px] text-[#CAD0EE] motion-safe:animate-fadeUp"
          style={{ animationDelay: "220ms" }}
        >
          <p>Your learning materials, understood.</p>
          <p>Your study plan, personalized.</p>
        </div>

        <div
          className="inline-flex items-center bg-[#D2F5F2] px-3 py-1.5 md:px-4 md:py-2 rounded-full mt-5 md:mt-7 motion-safe:animate-fadeUp"
          style={{ animationDelay: "320ms" }}
        >
          <svg
            className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#077D74] mr-1.5 flex-shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
            <path d="M6 12v5c3 3 9 3 12 0v-5" />
          </svg>
          <span className="text-[10px] md:text-[11px] font-bold tracking-wider text-[#077D74] uppercase">
            University Learning Companion
          </span>
        </div>
      </div>

      {/* ================= LOADING ================= */}
      <div
        className="absolute bottom-11 md:bottom-16 inset-x-0 flex flex-col items-center px-6 motion-safe:animate-fadeIn"
        style={{ animationDelay: "450ms" }}
        role="status"
        aria-live="polite"
      >
        <div
          className="w-[160px] md:w-[220px] h-[5px] bg-[#3B3F88] rounded-full overflow-hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div
            className="h-full bg-white rounded-full transition-[width] duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2.5 text-[11px] md:text-[13px] text-[#9A9FCB] text-center">{statusMessage}</p>
      </div>
    </div>
  );
}
