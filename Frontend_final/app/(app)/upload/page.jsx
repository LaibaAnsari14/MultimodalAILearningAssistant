import { Suspense } from "react";
import AddMaterialScreen from "@/components/screens/AddMaterialScreen";

export const metadata = {
  title: "Add material – CurioCortex",
};

export default function UploadPage() {
  // useSearchParams() (for ?course=) requires a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <AddMaterialScreen />
    </Suspense>
  );
}
