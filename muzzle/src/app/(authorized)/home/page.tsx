import {
  getCardDistribution,
  getLearningHistory,
  getStudiedDays,
} from "@/features/charts/api";
import { getDecks } from "@/features/deck/api";
import HomePage from "./_components";

export default async function Home() {
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth(); // 0始まり

  const [decks, learningHistory, cardDistribution, studiedDays] =
    await Promise.all([
      getDecks(),
      getLearningHistory(),
      getCardDistribution(),
      getStudiedDays(currentYear, currentMonth + 1), // バックエンドは1始まり
    ]);

  return (
    <HomePage
      decks={decks}
      learningHistory={learningHistory}
      cardDistribution={cardDistribution}
      studiedDays={studiedDays.studiedDays}
      currentYear={currentYear}
      currentMonth={currentMonth}
    />
  );
}
