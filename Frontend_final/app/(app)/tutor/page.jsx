import { Suspense } from "react";
import TutorScreen from "@/components/screens/TutorScreen";

export const metadata = { title: "AI Tutor – CurioCortex" };

export default function TutorPage() {
  // useSearchParams() (for ?course=) requires a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <TutorScreen />
    </Suspense>
  );
}