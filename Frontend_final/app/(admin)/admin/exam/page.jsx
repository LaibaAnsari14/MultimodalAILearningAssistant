import { Suspense } from "react";
import AdminExamScreen from "@/components/screens/admin/AdminExamScreen";

export const metadata = { title: "Exam coverage – CurioCortex admin" };

export default function AdminExamPage() {
  // useSearchParams() (for ?course=) requires a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <AdminExamScreen />
    </Suspense>
  );
}
