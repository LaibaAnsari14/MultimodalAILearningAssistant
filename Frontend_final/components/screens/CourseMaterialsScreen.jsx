"use client";

import { useCallback, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import ROUTES from "@/config/routes";
import materialsService from "@/services/materialsService";
import useAsyncData from "@/hooks/useAsyncData";
import useDebouncedValue from "@/hooks/useDebouncedValue";

import PageHeader from "@/components/ui/PageHeader";
import FilterInput from "@/components/ui/FilterInput";
import ErrorState from "@/components/ui/ErrorState";
import MaterialTabs from "@/components/materials/MaterialTabs";
import MaterialSection from "@/components/materials/MaterialSection";
import UploadCallout from "@/components/materials/UploadCallout";

const TABS = [
  { id: "uploads", label: "Uploads" },
  { id: "mine", label: "My Uploads" },
  { id: "bookmarks", label: "Bookmarks" },
];

/**
 * Screen: Course materials (web view)
 * Tabs (kept in ?tab=): Uploads (teacher + student, searchable), My Uploads, Bookmarks.
 * Desktop: teacher and student uploads side by side.
 */
export default function CourseMaterialsScreen({ courseId }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "uploads";

  const fetchCourse = useCallback(() => materialsService.getCourse(courseId), [courseId]);
  const { data: course, loading, error, reload } = useAsyncData(fetchCourse);

  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim(), 300);

  const setTab = (id) => router.replace(`${pathname}?tab=${id}`, { scroll: false });
  const uploadHref = ROUTES.uploadFor(courseId);

  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Materials" fallbackHref={ROUTES.materials} />

      {loading && !course ? (
        <div className="mt-5 space-y-3" aria-busy="true">
          <div className="h-10 w-2/3 rounded-[10px] bg-[#E1E4F0] animate-pulse" />
          <div className="h-9 rounded-full bg-[#E1E4F0] animate-pulse" />
        </div>
      ) : error && !course ? (
        <ErrorState title="Couldn’t load this course" message={error.message} onRetry={reload} />
      ) : (
        <>
          <div className="mt-4 motion-safe:animate-fadeIn">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[17px] lg:text-[20px] font-bold text-curio-accent">{course.abbreviation}</p>
              <span className="text-[11px] lg:text-[12px] text-curio-muted">{course.term}</span>
            </div>
            <p className="mt-0.5 text-[11px] lg:text-[12.5px] text-curio-muted">{course.title}</p>
          </div>

          <div className="mt-4">
            <MaterialTabs tabs={TABS} value={tab} onChange={setTab} />
          </div>

          {tab === "uploads" && (
            <div className="mt-4 space-y-5">
              <FilterInput value={search} onChange={setSearch} placeholder="Search" label="Search materials" />
              <div className="grid gap-5 lg:gap-6 lg:grid-cols-2 lg:items-start">
                <MaterialSection courseId={courseId} scope="teacher" title="Teacher uploads" query={query} />
                <MaterialSection
                  courseId={courseId}
                  scope="student"
                  title="Student uploads"
                  query={query}
                  style={{ animationDelay: "80ms" }}
                />
              </div>
              <UploadCallout href={uploadHref} />
            </div>
          )}

          {tab === "mine" && (
            <div className="mt-3 space-y-4">
              <MaterialSection
                courseId={courseId}
                scope="mine"
                title="My uploads"
                showActions={false}
                emptyText="You haven’t uploaded anything for this course yet."
              />
              <UploadCallout href={uploadHref} title="Upload your material" note="Your uploads" />
            </div>
          )}

          {tab === "bookmarks" && (
            <div className="mt-3">
              <MaterialSection
                courseId={courseId}
                scope="bookmarks"
                title="Bookmarks"
                emptyText="No bookmarks yet. Tap Bookmark on any material to save it here."
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
