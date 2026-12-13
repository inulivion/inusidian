import DeckSettingsPage from "@/app/(authorized)/decks/[deckId]/settings/_components";
import { getDeck } from "@/features/deck/api";

type Params = {
  params: Promise<{ deckId: string }>;
};

export default async function DeckSettings({ params }: Params) {
  const { deckId } = await params;
  const deck = await getDeck(deckId);

  return <DeckSettingsPage deck={deck} />;
}
