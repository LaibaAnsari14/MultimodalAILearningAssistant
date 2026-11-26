"use client";

import { useCallback, useState } from "react";
import { AlignLeft, ChevronLeft, CircleHelp, Layers, MessageCircle } from "lucide-react";

import ROUTES from "@/config/routes";
import courseService, { CourseNotFoundError } from "@/services/courseService";
import useAsyncData from "@/hooks/useAsyncData";

import PageHeader from "@/components/ui/PageHeader";
import SectionCard from "@/components/ui/SectionCard";
import ErrorState from "@/components/ui/ErrorState";
import QuickActions from "@/components/dashboard/QuickActions";
import CurrentModuleCard from "@/components/course/CurrentModuleCard";
import ModuleRow from "@/components/course/ModuleRow";

/** Modules shown before "View all" expands the list. */
const MODULE_PREVIEW = 5;

const courseActions = (courseId) => [
  { id: "ask-ai", label: "Ask AI", href: ROUTES.courseTutor(courseId), icon: MessageCircle, tone: "indigo" },
  { id: "summary", label: "Summary", href: ROUTES.courseTool("summary", courseId), icon: AlignLeft, tone: "teal" },
  { id: "quiz", label: "Quiz", href: ROUTES.courseTool("quiz", courseId), icon: CircleHelp, tone: "amber" },
  { id: "flashcards", label: "Flashcards", href: ROUTES.courseTool("flashcards", courseId), icon: Layers, tone: "indigo" },
];

/**
 * Screen: Course detail (web view)
 * Current module, course tools and module timeline from courseService.
 * Desktop: module card + tools left, module list right.
 */
export default function CourseScreen({ courseId }) {
  const fetchCourse = useCallback(() => courseService.getCourse(courseId), [courseId]);
  const { data: course, loading, error, reload } = useAsyncData(fetchCourse);
  const [showAll, setShowAll] = useState(false);

  if (loading && !course) return <CourseSkeleton />;

  if (error && !course) {
    const notFound = error instanceof CourseNotFoundError;
    return (
      <div className="max-w-[1100px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
        <PageHeader title="Course" backIcon={ChevronLeft} />
        <ErrorState
          title={notFound ? "Course not found" : "Couldn’t load this course"}
          message={error.message}
          onRetry={notFound ? undefined : reload}
        />
      </div>
    );
  }

  const modules = showAll ? course.modules : course.modules.slice(0, MODULE_PREVIEW);

  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader
        title={course.abbreviation ? `${course.title} (${course.abbreviation})` : course.title}
        subtitle={[course.code, course.teacherName].filter(Boolean).join(" · ")}
        backIcon={ChevronLeft}
      />

      <div className="mt-4 lg:mt-7 grid gap-4 lg:gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7 space-y-4 lg:space-y-6">
          {course.currentModule && <CurrentModuleCard courseId={course.id} module={course.currentModule} />}
          <div className="motion-safe:animate-fadeUp" style={{ animationDelay: "80ms" }}>
            <QuickActions actions={courseActions(course.id)} bordered label="Course tools" />
          </div>
        </div>

        <SectionCard
          title="Course modules"
          className="lg:col-span-5 motion-safe:animate-fadeUp"
          style={{ animationDelay: "160ms" }}
          action={
            course.modules.length > MODULE_PREVIEW
              ? { label: showAll ? "Show less" : "View all", onClick: () => setShowAll((v) => !v) }
              : undefined
          }
        >
          {course.modules.length === 0 ? (
            <p className="px-1.5 py-3 text-[13px] text-curio-muted">No modules published yet.</p>
          ) : (
            modules.map((m) => <ModuleRow key={m.id} courseId={course.id} module={m} />)
          )}
        </SectionCard>
      </div>
    </div>
  );
}

function CourseSkeleton() {
  const block = "rounded-[16px] bg-[#E1E4F0] animate-pulse";
  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10" aria-busy="true" aria-label="Loading course">
      <div className="flex items-center gap-3.5">
        <div className={`${block} w-[36px] h-[36px] !rounded-[10px]`} />
        <div className="flex-1 space-y-2">
          <div className={`${block} h-5 w-2/3`} />
          <div className={`${block} h-3 w-1/4`} />
        </div>
      </div>
      <div className="mt-5 grid gap-4 lg:gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <div className={`${block} h-[170px] lg:h-[220px]`} />
          <div className={`${block} h-[70px]`} />
        </div>
        <div className={`${block} lg:col-span-5 h-[260px]`} />
      </div>
    </div>
  );
}
