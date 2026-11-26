import MaterialProcessingScreen from "@/components/screens/teacher/MaterialProcessingScreen";

export const metadata = { title: "Preparing material – CurioCortex" };

export default function MaterialProcessingPage({ params }) {
  return <MaterialProcessingScreen materialId={decodeURIComponent(params.materialId)} />;
}