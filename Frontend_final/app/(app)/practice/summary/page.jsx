import { Suspense } from "react";
import GenerateSummaryScreen from "@/components/screens/GenerateSummaryScreen";

export const metadata = { title: "Generate summary – CurioCortex" };

export default function GenerateSummaryPage() {
  return (
    <Suspense fallback={null}>
      <GenerateSummaryScreen />
    </Suspense>
  );
}