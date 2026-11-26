import { Suspense } from "react";
import CourseMaterialsScreen from "@/components/screens/CourseMaterialsScreen";

export const metadata = {
  title: "Course materials – CurioCortex",
};

export default function CourseMaterialsPage({ params }) {
  // useSearchParams() (for ?tab=) requires a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <CourseMaterialsScreen courseId={decodeURIComponent(params.courseId)} />
    </Suspense>
  );
}
