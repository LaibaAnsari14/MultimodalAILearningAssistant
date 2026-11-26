import { Suspense } from "react";
import TopicTrackerScreen from "@/components/screens/teacher/TopicTrackerScreen";

export const metadata = { title: "Topic tracker – CurioCortex" };

export default function TopicTrackerPage() {
  // useSearchParams() (for ?allocation=) requires a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <TopicTrackerScreen />
    </Suspense>
  );
}