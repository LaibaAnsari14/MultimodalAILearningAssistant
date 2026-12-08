import { Suspense } from "react";
import ExamPrepScreen from "@/components/screens/ExamPrepScreen";

export const metadata = { title: "Exam preparation – CurioCortex" };

export default function ExamPrepPage() {
  return (
    <Suspense fallback={null}>
      <ExamPrepScreen />
    </Suspense>
  );
}
