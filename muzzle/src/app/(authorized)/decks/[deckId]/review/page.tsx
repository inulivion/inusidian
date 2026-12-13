import ReviewPage from "@/app/(authorized)/decks/[deckId]/review/_components";
import { getDueCards } from "@/features/review/api";

type Params = {
  params: Promise<{ deckId: string }>;
};

export default async function Review({ params }: Params) {
  const { deckId } = await params;
  const cards = await getDueCards(deckId);

  return <ReviewPage deckId={deckId} data={cards} />;
}
