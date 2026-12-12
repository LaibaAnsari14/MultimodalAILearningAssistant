"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, FileText, Layers, ListChecks, Loader2 } from "lucide-react";

import ROUTES from "@/config/routes";
import examService from "@/services/examService";
import useAsyncData from "@/hooks/useAsyncData";

import PageHeader from "@/components/ui/PageHeader";
import ErrorState from "@/components/ui/ErrorState";
import SegmentedTabs from "@/components/ui/SegmentedTabs";
import MaterialTypeIcon from "@/components/materials/MaterialTypeIcon";
import CoverageBoard from "@/components/exam/CoverageBoard";
import ExamToggle from "@/components/exam/ExamToggle";
import ExamMaterialPicker from "@/components/exam/ExamMaterialPicker";

const ROW =
  "group flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] bg-white border border-[#E6E8F2] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-curio-accent";

function formatDate(iso) {
  return iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "";
}

function MaterialList({ items, empty, showUploader }) {
  if (!items.length) return <p className="mt-3 text-[13.5px] text-curio-muted">{empty}</p>;
  return (
    <ul className="mt-3 grid gap-2 lg:grid-cols-2">
      {items.map((m) => (
        <li key={m.id}>
          <Link href={ROUTES.material(m.id)} className={ROW}>
            <MaterialTypeIcon type={m.type} />
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-semibold text-curio-ink truncate">{m.title}</span>
              <span className="block text-[11.5px] text-curio-muted">
                {m.weekNo ? `Week ${m.weekNo}` : ""}
                {showUploader && m.uploader?.name ? ` · ${m.uploader.role === "me" ? "You" : m.uploader.name}` : ""}
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-curio-primary" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Screen: Exam Preparation (student).
 * The weeks of each exam are set by the course's teachers (default: mid-term 1–8,
 * final 9–17 for Fall 2026); the exam shown first follows the current week. Lists the student's
 * own lectures for those weeks and every teacher's material on the topics they have
 * all taught. The student ticks the week materials to revise from (lectures are
 * ticked by default; student uploads only when picked) and generates an exam
 * summary, quiz or flashcards from all ticked materials.
 */
export default function ExamPrepScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const courseId = params.get("course") || undefined;
  const exam = params.get("exam") || undefined;

  const fetchOverview = useCallback(() => examService.getOverview(courseId, exam), [courseId, exam]);
  const { data, loading, error, reload } = useAsyncData(fetchOverview);

  const [tab, setTab] = useState("lectures");
  const [busy, setBusy] = useState(null); // "summary" | "quiz" | "flashcards"
  const [actionError, setActionError] = useState("");

  const select = (next) => router.replace(ROUTES.examPrep(next.courseId ?? courseId, next.exam ?? exam));

  const c = data?.coverage;
  const saved = data ? data.summaries.length + data.quizzes.length + data.decks.length : 0;

  // Week materials of this exam: every lecture (own section + all teachers), then student uploads.
  const examMaterials = useMemo(() => {
    if (!data) return [];
    const lectures = [...data.myLectures, ...data.commonMaterials].filter((m, i, all) => all.findIndex((x) => x.id === m.id) === i);
    return [...lectures, ...data.studentUploads.map((m) => ({ ...m, studentUpload: true }))];
  }, [data]);

  // Lectures are ticked by default; student uploads only when the student picks them.
  const [picked, setPicked] = useState([]);
  useEffect(() => {
    setPicked(examMaterials.filter((m) => !m.studentUpload && m.processingStatus === "indexed").map((m) => m.id));
  }, [examMaterials]);
  const canGenerate = picked.length > 0;

  const generate = async (kind) => {
    setBusy(kind);
    setActionError("");
    try {
      if (kind === "summary") {
        const { id } = await examService.createSummary(data.course.id, c.exam, picked);
        router.push(ROUTES.examSummary(id));
      } else if (kind === "flashcards") {
        const { id } = await examService.createFlashcards({ courseId: data.course.id, exam: c.exam, materialIds: picked, count: 15 });
        router.push(ROUTES.flashcardsStudy(id));
      } else {
        const { id } = await examService.createQuiz({
          courseId: data.course.id,
          exam: c.exam,
          count: 10,
          difficulty: "easy",
          questionType: "mcq",
          materialIds: picked,
        });
        router.push(ROUTES.quizPlay(id));
      }
    } catch (e) {
      setActionError(e.message);
      setBusy(null);
    }
  };

  const button =
    "h-[42px] px-4 inline-flex items-center justify-center gap-2 rounded-[12px] text-[14px] font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <div className="max-w-[900px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Exam Preparation" fallbackHref={ROUTES.home} />

      {loading && !data ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          {[36, 24, 42, 200].map((h, i) => (
            <div key={i} className="rounded-[14px] bg-[#E1E4F0] animate-pulse" style={{ height: h }} />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="Couldn’t load exam preparation" message={error.message} onRetry={reload} />
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {data.courses.length > 1 ? (
              <SegmentedTabs
                tabs={data.courses.map((x) => ({ id: x.id, label: x.abbreviation }))}
                value={data.course.id}
                onChange={(id) => select({ courseId: id })}
                label="Course"
              />
            ) : (
              <p className="text-[15px] font-bold text-curio-ink">{data.course.title}</p>
            )}
            <ExamToggle value={c.exam} onChange={(e) => select({ exam: e })} />
          </div>

          <p className="mt-4 text-[14px] text-curio-ink">
            <span className="font-bold">
              Weeks {c.fromWeek}–{c.toWeek}
            </span>
            <span className="text-curio-muted">
              {" "}
              · {c.examTopicsCount} {c.examTopicsCount === 1 ? "topic" : "topics"} in this exam
            </span>
          </p>

          <section className="mt-4" aria-labelledby="exam-materials-heading">
            <h2 id="exam-materials-heading" className="text-[15px] font-bold text-curio-ink">
              Choose week materials
            </h2>
            <p className="text-[12.5px] text-curio-muted">The summary, quiz and flashcards are made from every material you tick.</p>
            <ExamMaterialPicker materials={examMaterials} value={picked} onChange={setPicked} disabled={busy !== null} />
          </section>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={!canGenerate || busy !== null}
              onClick={() => generate("summary")}
              className={`${button} bg-curio-primary text-white hover:bg-curio-accent`}
            >
              {busy === "summary" ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              Exam summary
            </button>
            <button
              type="button"
              disabled={!canGenerate || busy !== null}
              onClick={() => generate("quiz")}
              className={`${button} bg-[#E4E6F8] text-curio-accent hover:bg-[#D9DCF5]`}
            >
              {busy === "quiz" ? <Loader2 className="w-4 h-4 animate-spin" /> : <ListChecks className="w-4 h-4" />}
              Exam quiz
            </button>
            <button
              type="button"
              disabled={!canGenerate || busy !== null}
              onClick={() => generate("flashcards")}
              className={`${button} bg-[#E4E6F8] text-curio-accent hover:bg-[#D9DCF5]`}
            >
              {busy === "flashcards" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />}
              Flashcards
            </button>
          </div>
          {(busy || actionError || !canGenerate) && (
            <p role={actionError ? "alert" : undefined} aria-live="polite" className={`mt-2 text-[12.5px] ${actionError ? "text-[#D63A4A]" : "text-curio-muted"}`}>
              {actionError ||
                (busy
                  ? "This can take a minute or two."
                  : examMaterials.length === 0
                    ? "Available once your teachers upload lecture material for these weeks."
                    : `Tick at least one material to generate from (${picked.length} selected).`)}
            </p>
          )}

          <section className="mt-6">
            <SegmentedTabs
              tabs={[
                { id: "lectures", label: "My lectures" },
                { id: "common", label: "All teachers" },
                { id: "topics", label: "Topics" },
                ...(saved ? [{ id: "saved", label: `Saved (${saved})` }] : []),
              ]}
              value={tab}
              onChange={setTab}
              label="Exam preparation sections"
            />
            {tab === "lectures" && <MaterialList items={data.myLectures} empty="No lectures for these weeks yet." />}
            {tab === "common" && <MaterialList items={data.commonMaterials} showUploader empty="No lectures taught by all teachers yet." />}
            {tab === "topics" && (
              <div className="mt-3">
                <CoverageBoard key={`${c.exam}-${c.fromWeek}-${c.toWeek}`} coverage={c} />
              </div>
            )}
            {tab === "saved" && (
              <ul className="mt-3 grid gap-2 lg:grid-cols-2">
                {data.summaries.map((s) => (
                  <li key={`s-${s.id}`}>
                    <Link href={ROUTES.examSummary(s.id)} className={ROW}>
                      <FileText className="w-[18px] h-[18px] text-curio-accent" aria-hidden="true" />
                      <span className="flex-1 text-[14px] font-semibold text-curio-ink">Exam summary</span>
                      <span className="text-[11.5px] text-curio-muted">{formatDate(s.createdAt)}</span>
                    </Link>
                  </li>
                ))}
                {data.decks.map((d) => (
                  <li key={`d-${d.id}`}>
                    <Link href={ROUTES.flashcardsStudy(d.id)} className={ROW}>
                      <Layers className="w-[18px] h-[18px] text-curio-accent" aria-hidden="true" />
                      <span className="flex-1 text-[14px] font-semibold text-curio-ink">Flashcards · {d.cards} cards</span>
                      <span className="text-[11.5px] text-curio-muted">{formatDate(d.createdAt)}</span>
                    </Link>
                  </li>
                ))}
                {data.quizzes.map((q) => (
                  <li key={`q-${q.id}`}>
                    <Link href={q.finished ? ROUTES.quizResults(q.id) : ROUTES.quizPlay(q.id)} className={ROW}>
                      <ListChecks className="w-[18px] h-[18px] text-curio-accent" aria-hidden="true" />
                      <span className="flex-1 min-w-0 text-[14px] font-semibold text-curio-ink truncate">{q.title}</span>
                      <span className="text-[11.5px] font-semibold text-curio-accent">{q.finished ? `${q.score}/${q.total}` : "Continue"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
