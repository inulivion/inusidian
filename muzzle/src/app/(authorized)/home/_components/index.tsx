import { Calendar } from "@/features/charts/components/Calendar";
import { PieChart } from "@/features/charts/components/PieCharts";
import { Tooltips } from "@/features/charts/components/Tooltips";
import type {
  CardSuccessDistributionEntry,
  LearningHistoryEntry,
} from "@/features/charts/types";
import { DeckTable } from "@/features/deck/components/DeckTable";
import type { DeckSummary } from "@/features/deck/types";

type Props = {
  decks: DeckSummary[];
  learningHistory: LearningHistoryEntry[];
  cardDistribution: CardSuccessDistributionEntry[];
  studiedDays: number[];
  currentYear: number;
  currentMonth: number;
};

export default function HomePage({
  decks,
  learningHistory,
  cardDistribution,
  studiedDays,
  currentYear,
  currentMonth,
}: Props) {
  return (
    <div className="mb-5">
      <DeckTable decks={decks} />

      <div className="mb-6 flex w-full flex-col items-stretch gap-6 md:flex-row">
        <div className="min-w-0 flex-1">
          <Tooltips data={learningHistory} />
        </div>
        <div className="min-w-0 flex-1">
          <PieChart data={cardDistribution} />
        </div>
        <div className="min-w-0 flex-1">
          <Calendar
            initialStudiedDays={studiedDays}
            initialYear={currentYear}
            initialMonth={currentMonth}
          />
        </div>
      </div>
    </div>
  );
}
