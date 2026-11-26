import SummaryScreen from "@/components/screens/SummaryScreen";

export const metadata = { title: "Summary – CurioCortex" };

export default function SummaryPage({ params }) {
  return <SummaryScreen summaryId={decodeURIComponent(params.summaryId)} />;
}