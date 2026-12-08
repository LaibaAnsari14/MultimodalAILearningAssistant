import { Suspense } from "react";
import TeacherStudentsScreen from "@/components/screens/teacher/TeacherStudentsScreen";

export const metadata = { title: "Students – CurioCortex" };

export default function TeacherStudentsPage() {
  // useSearchParams() requires a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <TeacherStudentsScreen />
    </Suspense>
  );
}
