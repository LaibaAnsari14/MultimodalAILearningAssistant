import ReviewUploadScreen from "@/components/screens/teacher/ReviewUploadScreen";

export const metadata = { title: "Review upload – CurioCortex" };

export default function ReviewUploadPage({ params }) {
  return <ReviewUploadScreen materialId={decodeURIComponent(params.materialId)} />;
}