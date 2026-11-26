import QuizResultsScreen from "@/components/screens/QuizResultsScreen";

export const metadata = { title: "Quiz complete – CurioCortex" };

export default function QuizResultsPage({ params }) {
  return <QuizResultsScreen quizId={decodeURIComponent(params.quizId)} />;
}