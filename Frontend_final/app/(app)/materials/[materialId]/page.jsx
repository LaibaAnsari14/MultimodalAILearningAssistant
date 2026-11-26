import MaterialViewerScreen from "@/components/screens/MaterialViewerScreen";

export const metadata = { title: "Material – CurioCortex" };

export default function MaterialPage({ params }) {
  return <MaterialViewerScreen materialId={decodeURIComponent(params.materialId)} />;
}