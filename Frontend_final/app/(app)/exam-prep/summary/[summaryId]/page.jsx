import ExamSummaryScreen from "@/components/screens/ExamSummaryScreen";

export const metadata = { title: "Exam summary – CurioCortex" };

export default function ExamSummaryPage({ params }) {
  return <ExamSummaryScreen summaryId={decodeURIComponent(params.summaryId)} />;
}
