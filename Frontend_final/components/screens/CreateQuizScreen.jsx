"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, FileText, Gauge, LoaderCircle, Play } from "lucide-react";

import ROUTES from "@/config/routes";
import { QUESTION_TYPES, QUIZ_COUNTS, QUIZ_DIFFICULTIES, SECONDS_PER_QUESTION } from "@/config/practiceOptions";
import quizService from "@/services/quizService";
import useStudyCatalog from "@/hooks/useStudyCatalog";

import PageHeader from "@/components/ui/PageHeader";
import PrimaryButton from "@/components/ui/PrimaryButton";
import StickyFooter from "@/components/ui/StickyFooter";
import ErrorState from "@/components/ui/ErrorState";
import SelectField from "@/components/form/SelectField";
import RadioCard from "@/components/form/RadioCard";

const Label = ({ id, children }) => (
  <p id={id} className="text-[12.5px] lg:text-[13.5px] font-semibold text-curio-ink">
    {children}
  </p>
);

/**
 * Screen: Create a quiz (web view)
 * Subject -> material, number of questions, difficulty, question type.
 */
export default function CreateQuizScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const catalog = useStudyCatalog();

  const [courseId, setCourseId] = useState("");
  const [materialId, setMaterialId] = useState("");
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState("easy");
  const [questionType, setQuestionType] = useState("mcq");
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  // Initial selection from ?material= / ?course=.
  useEffect(() => {
    if (!catalog.ready || materialId) return;
    const initial = catalog.defaultMaterialId(params.get("material"), params.get("course") ?? "ml");
    setMaterialId(initial);
    setCourseId(catalog.materials.find((m) => m.id === initial)?.courseId ?? "");
  }, [catalog, materialId, params]);

  const changeCourse = (id) => {
    setCourseId(id);
    setMaterialId(catalog.materialsFor(id)[0]?.id ?? "");
  };

  const start = async () => {
    if (!materialId || starting) return;
    setStarting(true);
    setError("");
    try {
      const topicId = params.get("topic") ?? undefined; // focused revision (from "Revise")
      const { id } = await quizService.create({ courseId, materialId, topicId, count, difficulty, questionType });
      router.push(ROUTES.quizPlay(id));
    } catch (err) {
      setError(err.message || "Couldn’t create the quiz. Please try again.");
      setStarting(false);
    }
  };

  const minutes = Math.max(1, Math.round((count * SECONDS_PER_QUESTION) / 60));

  return (
    <div className="max-w-[720px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 min-h-[calc(100vh-88px)] lg:min-h-screen flex flex-col">
      <PageHeader title="Create a quiz" fallbackHref={ROUTES.practice} />

      {catalog.error && !catalog.ready ? (
        <ErrorState title="Couldn’t load your courses" message={catalog.error.message} onRetry={catalog.reload} />
      ) : (
        <div className="mt-4 flex-1 space-y-4 motion-safe:animate-fadeUp">
          <SelectField
            id="quiz-subject"
            label="Subject"
            icon={BookOpen}
            options={catalog.courses.map((c) => ({ value: c.id, label: c.title }))}
            placeholder={catalog.ready ? "Choose a subject" : "Loading…"}
            value={courseId}
            onChange={changeCourse}
            disabled={starting}
          />
          <SelectField
            id="quiz-material"
            label="Material or topic"
            icon={FileText}
            options={catalog.materialsFor(courseId).map((m) => ({ value: m.id, label: m.title }))}
            placeholder="Choose a material"
            value={materialId}
            onChange={setMaterialId}
            disabled={starting || !courseId}
          />

          <div>
            <Label id="quiz-count">Number of questions</Label>
            <div role="radiogroup" aria-labelledby="quiz-count" className="mt-2 flex gap-2">
              {QUIZ_COUNTS.map((n) => {
                const active = n === count;
                return (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setCount(n)}
                    disabled={starting}
                    className={`w-[36px] h-[36px] lg:w-[42px] lg:h-[42px] rounded-full text-[13px] lg:text-[14px] border transition-all duration-200
                      focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent ${
                        active
                          ? "bg-curio-primary border-curio-primary text-white font-semibold shadow-[0_6px_14px_-8px_rgba(47,49,146,0.9)]"
                          : "bg-white border-[#E2E5F0] text-curio-ink hover:border-curio-accent"
                      }`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label id="quiz-difficulty">Difficulty</Label>
            <div role="radiogroup" aria-labelledby="quiz-difficulty" className="mt-2 space-y-2.5">
              {QUIZ_DIFFICULTIES.map((d) => (
                <RadioCard
                  key={d.value}
                  indicator="left"
                  checked={difficulty === d.value}
                  onSelect={() => setDifficulty(d.value)}
                  label={d.label}
                  description={d.description}
                  disabled={starting}
                  className="px-3 py-2"
                />
              ))}
            </div>
          </div>

          <div>
            <Label id="quiz-types">Question types</Label>
            <div role="radiogroup" aria-labelledby="quiz-types" className="mt-1.5 space-y-1">
              {QUESTION_TYPES.map((t) => {
                const active = questionType === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setQuestionType(t.value)}
                    disabled={starting}
                    className="flex items-center gap-2.5 py-1 text-[14.5px] lg:text-[15px] text-curio-ink rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent"
                  >
                    <span
                      aria-hidden="true"
                      className={`w-[18px] h-[18px] rounded-full flex items-center justify-center border-[1.5px] ${
                        active ? "bg-curio-primary border-curio-primary" : "bg-[#D5D8EE] border-[#B9BDDB]"
                      }`}
                    >
                      {active && <span className="w-[6px] h-[6px] rounded-full bg-white" />}
                    </span>
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-[12px] bg-[#D9F1F4] px-3 py-3.5" aria-live="polite">
            <span className="text-[12px] lg:text-[13px] text-curio-ink">
              {count} questions · about {minutes} {minutes === 1 ? "minute" : "minutes"}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#1593A6]">
              <Gauge className="w-[14px] h-[14px]" strokeWidth={2} aria-hidden="true" />
              Adaptive
            </span>
          </div>

          {error && (
            <p role="alert" className="text-[13px] text-red-500">
              {error}
            </p>
          )}
        </div>
      )}

      <StickyFooter>
        <PrimaryButton
          onClick={start}
          disabled={!materialId || starting}
          className="!h-[48px] lg:!h-[52px] inline-flex items-center justify-center gap-2.5"
        >
          {starting ? (
            <LoaderCircle className="w-[18px] h-[18px] animate-spin" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Play className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
          )}
          {starting ? "Preparing quiz…" : "Start quiz"}
        </PrimaryButton>
      </StickyFooter>
    </div>
  );
}
