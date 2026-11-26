import { Suspense } from "react";
import GenerateFlashcardsScreen from "@/components/screens/GenerateFlashcardsScreen";

export const metadata = { title: "Generate flashcards – CurioCortex" };

export default function GenerateFlashcardsPage() {
  return (
    <Suspense fallback={null}>
      <GenerateFlashcardsScreen />
    </Suspense>
  );
}