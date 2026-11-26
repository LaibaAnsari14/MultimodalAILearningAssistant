"use client";

import { useMemo, useState } from "react";
import { Info } from "lucide-react";

import materialsService from "@/services/materialsService";
import useAsyncData from "@/hooks/useAsyncData";

import PageHeader from "@/components/ui/PageHeader";
import FilterInput from "@/components/ui/FilterInput";
import ErrorState from "@/components/ui/ErrorState";
import CourseMaterialCard from "@/components/materials/CourseMaterialCard";

const fetchCourses = () => materialsService.getCourses();

/**
 * Screen: Materials — enrolled courses for the current semester (web view).
 * Desktop: course cards in two columns.
 */
export default function MaterialsScreen() {
  const { data, loading, error, reload } = useAsyncData(fetchCourses);
  const [filter, setFilter] = useState("");

  const courses = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!data) return [];
    if (!term) return data.courses;
    return data.courses.filter((c) =>
      `${c.abbreviation} ${c.title} ${c.teacherName}`.toLowerCase().includes(term)
    );
  }, [data, filter]);

  return (
    <div className="max-w-[960px] mx-auto px-5 md:px-8 pt-5 lg:pt-9 pb-10">
      <PageHeader title="Materials" />

      <FilterInput
        className="mt-5 motion-safe:animate-fadeIn"
        value={filter}
        onChange={setFilter}
        placeholder="Search enrolled courses..."
      />

      {loading && !data ? (
        <div className="mt-6 grid gap-3 lg:grid-cols-2" aria-busy="true" aria-label="Loading courses">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[112px] rounded-[16px] bg-[#E1E4F0] animate-pulse" />
          ))}
        </div>
      ) : error && !data ? (
        <ErrorState title="Couldn’t load your courses" message={error.message} onRetry={reload} />
      ) : (
        <>
          <div className="mt-6 flex items-center justify-between gap-3">
            <h2 className="text-[17px] lg:text-[19px] font-bold text-curio-ink">Current semester</h2>
            {data.term && (
              <span className="px-2.5 py-1 rounded-full bg-[#E2E4F7] text-curio-accent text-[11px] font-semibold">
                {data.term}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11.5px] lg:text-[12.5px] text-curio-muted">
            {data.courses.length} enrolled {data.courses.length === 1 ? "course" : "courses"} · {data.totalMaterials}{" "}
            learning materials
          </p>

          {courses.length === 0 ? (
            <p className="mt-6 text-[13.5px] text-curio-muted">No courses match “{filter}”.</p>
          ) : (
            <div className="mt-4 grid gap-3 lg:gap-4 lg:grid-cols-2">
              {courses.map((course, i) => (
                <CourseMaterialCard key={course.id} course={course} style={{ animationDelay: `${i * 60}ms` }} />
              ))}
            </div>
          )}

          <p className="mt-5 flex items-start gap-2 text-[11.5px] lg:text-[12.5px] leading-[17px] text-curio-muted">
            <Info className="w-[15px] h-[15px] mt-[1px] flex-shrink-0" strokeWidth={1.8} aria-hidden="true" />
            Choose a course to view teacher materials and add your own study resources.
          </p>
        </>
      )}
    </div>
  );
}
