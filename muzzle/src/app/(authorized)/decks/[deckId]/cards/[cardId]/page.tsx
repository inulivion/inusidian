import { CardPage } from "@/app/(authorized)/decks/[deckId]/cards/[cardId]/_components";
import { getCard } from "@/features/card/api";

type Params = {
  params: Promise<{ deckId: string; cardId: string }>;
};

export default async function Card({ params }: Params) {
  const { deckId, cardId } = await params;
  const card = await getCard(deckId, cardId);

  return <CardPage card={card} />;
}
