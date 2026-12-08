import { Suspense } from "react";
import TeacherMaterialsScreen from "@/components/screens/teacher/TeacherMaterialsScreen";

export const metadata = { title: "Uploads – CurioCortex" };

export default function TeacherMaterialsPage() {
  // useSearchParams() requires a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <TeacherMaterialsScreen />
    </Suspense>
  );
}
