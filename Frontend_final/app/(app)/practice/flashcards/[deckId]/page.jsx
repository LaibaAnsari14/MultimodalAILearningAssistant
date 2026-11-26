import StudyFlashcardsScreen from "@/components/screens/StudyFlashcardsScreen";

export const metadata = { title: "Study flashcards – CurioCortex" };

export default function StudyFlashcardsPage({ params }) {
  return <StudyFlashcardsScreen deckId={decodeURIComponent(params.deckId)} />;
}