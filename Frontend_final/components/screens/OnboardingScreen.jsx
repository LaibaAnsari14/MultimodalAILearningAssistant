"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

import onboardingService from "@/services/onboardingService";
import ROUTES from "@/config/routes";
import { inter } from "@/lib/fonts";

import BrandMark from "@/components/ui/BrandMark";
import StepIndicator from "@/components/ui/StepIndicator";
import PrimaryButton from "@/components/ui/PrimaryButton";
import HeroCard from "@/components/onboarding/HeroCard";
import SlideText from "@/components/onboarding/SlideText";

/**
 * Screen 02: Onboarding – "Bring every way you learn" (web view)
 *
 * Desktop: hero card left, copy + actions right. Below `lg` it stacks
 * in the original mobile order. Owns flow state only; content comes from
 * onboardingService so it can move to the backend without UI changes.
 *
 * Keyboard: → / Enter = next, ← = previous.
 */
export default function OnboardingScreen() {
  const router = useRouter();
  const [slides, setSlides] = useState([]);
  const [totalSteps, setTotalSteps] = useState(0);
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let active = true;
    onboardingService.getSlides().then((data) => {
      if (!active) return;
      setSlides(data.slides);
      setTotalSteps(data.totalSteps);
    });
    return () => {
      active = false;
    };
  }, []);

  const finish = useCallback(
    async (skipped) => {
      if (leaving) return;
      setLeaving(true);
      await onboardingService.markCompleted({ skipped });
      router.push(ROUTES.afterOnboarding);
    },
    [leaving, router]
  );

  const goTo = useCallback(
    (i) => {
      if (i >= 0 && i < slides.length) setIndex(i);
    },
    [slides.length]
  );

  const handleNext = useCallback(() => {
    if (index < slides.length - 1) goTo(index + 1);
    else finish(false);
  }, [index, slides.length, goTo, finish]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target instanceof HTMLElement && e.target.closest("button")) return;
      if (e.key === "ArrowRight" || e.key === "Enter") handleNext();
      if (e.key === "ArrowLeft") goTo(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleNext, goTo, index]);

  const slide = slides[index];

  return (
    <div
      className={`${inter.className} min-h-screen w-full bg-curio-canvas text-curio-ink flex flex-col transition-opacity duration-300 ${
        leaving ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Header */}
      <header className="w-full max-w-6xl mx-auto px-5 md:px-10 pt-6 lg:pt-8 flex items-center justify-between motion-safe:animate-fadeIn">
        <BrandMark />
        <button
          type="button"
          onClick={() => finish(true)}
          className="text-[15px] text-curio-muted rounded-md px-2 py-1 -mr-2 transition-colors hover:text-curio-ink hover:bg-white/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
        >
          Skip
        </button>
      </header>

      {slide && (
        <main
          key={slide.id}
          className="flex-1 w-full max-w-6xl mx-auto px-5 md:px-10 py-10 lg:py-12 grid lg:grid-cols-2 gap-12 lg:gap-20 items-center"
        >
          <div className="w-full max-w-[350px] md:max-w-[440px] lg:max-w-[500px] mx-auto lg:mx-0">
            <HeroCard image={slide.image} badge={slide.badge} features={slide.features} />
          </div>

          <div className="w-full max-w-[440px] lg:max-w-none mx-auto lg:mx-0">
            <SlideText
              title={slide.title}
              titleHighlight={slide.titleHighlight}
              description={slide.description}
            />

            <div className="mt-10 lg:mt-12 motion-safe:animate-fadeUp" style={{ animationDelay: "350ms" }}>
              <StepIndicator
                total={totalSteps}
                current={index}
                available={slides.length}
                onSelect={goTo}
              />
              <PrimaryButton
                className="group mt-4 lg:mt-6 lg:w-[260px] inline-flex items-center justify-center gap-2.5"
                onClick={handleNext}
                disabled={leaving}
              >
                {slide.cta.icon === "arrow" && (
                  <ArrowRight
                    className="w-[18px] h-[18px] transition-transform duration-200 group-hover:translate-x-1"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
                {slide.cta.label}
              </PrimaryButton>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
