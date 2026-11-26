import QuizReviewScreen from "@/components/screens/QuizReviewScreen";

export const metadata = { title: "Review answers – CurioCortex" };

export default function QuizReviewPage({ params }) {
  return <QuizReviewScreen quizId={decodeURIComponent(params.quizId)} />;
}