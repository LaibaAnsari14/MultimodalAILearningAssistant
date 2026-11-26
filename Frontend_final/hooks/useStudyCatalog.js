"use client";

import { useMemo } from "react";
import practiceService from "@/services/practiceService";
import useAsyncData from "./useAsyncData";

const fetchCatalog = () => practiceService.getCatalog();

/**
 * Courses + materials for generator pickers, with lookup helpers.
 * `defaultMaterialId(materialParam, courseParam)` resolves URL params
 * (?material= / ?course=) to a sensible initial selection.
 */
export default function useStudyCatalog() {
  const { data, loading, error, reload } = useAsyncData(fetchCatalog);

  return useMemo(() => {
    const courses = data?.courses ?? [];
    const materials = data?.materials ?? [];
    const courseOf = (materialId) => courses.find((c) => c.id === materials.find((m) => m.id === materialId)?.courseId);
    const materialsFor = (courseId) => materials.filter((m) => !courseId || m.courseId === courseId);
    const defaultMaterialId = (materialParam, courseParam) =>
      materials.find((m) => m.id === materialParam)?.id ??
      materialsFor(courseParam)[0]?.id ??
      materials[0]?.id ??
      "";
    return { ready: Boolean(data), loading, error, reload, courses, materials, courseOf, materialsFor, defaultMaterialId };
  }, [data, loading, error, reload]);
}
