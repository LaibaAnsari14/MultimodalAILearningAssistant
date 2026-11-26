import { Suspense } from "react";
import CreateQuizScreen from "@/components/screens/CreateQuizScreen";

export const metadata = { title: "Create a quiz – CurioCortex" };

export default function CreateQuizPage() {
  return (
    <Suspense fallback={null}>
      <CreateQuizScreen />
    </Suspense>
  );
}