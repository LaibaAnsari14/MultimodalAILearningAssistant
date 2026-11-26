import { Suspense } from "react";
import TeacherUploadScreen from "@/components/screens/teacher/TeacherUploadScreen";

export const metadata = { title: "Upload material – CurioCortex" };

export default function TeacherUploadPage() {
  return (
    <Suspense fallback={null}>
      <TeacherUploadScreen />
    </Suspense>
  );
}