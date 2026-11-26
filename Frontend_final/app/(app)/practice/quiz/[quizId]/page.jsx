import QuizScreen from "@/components/screens/QuizScreen";

export const metadata = { title: "Quiz – CurioCortex" };

export default function QuizPage({ params }) {
  return <QuizScreen quizId={decodeURIComponent(params.quizId)} />;
}