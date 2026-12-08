import { Suspense } from "react";
import TeacherExamScreen from "@/components/screens/teacher/TeacherExamScreen";

export const metadata = { title: "Exam coverage – CurioCortex" };

export default function TeacherExamPage() {
  // useSearchParams() requires a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <TeacherExamScreen />
    </Suspense>
  );
}
