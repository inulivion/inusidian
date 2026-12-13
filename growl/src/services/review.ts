import { eq } from "drizzle-orm";
import { cardLogs, cards, type Card } from "../db/schema";
import type { Database } from "../env";
import { addDays, today } from "../lib/date";
import { nextReviewInterval } from "../lib/srs";
import type { ReviewInput } from "../schemas/card";

/**
 * 復習結果を記録する。
 * 正解: 成功回数 +1、回答時間に応じて復習間隔を延ばす。不正解: 成功回数と間隔をリセットし今日を復習日にする。
 */
export async function recordReview(
  db: Database,
  card: Card,
  { result, answerTime }: ReviewInput,
) {
  const base = today();
  const schedule =
    result === "success"
      ? (() => {
          const successCount = card.successCount + 1;
          const reviewInterval = nextReviewInterval(
            successCount,
            card.reviewInterval,
            answerTime,
          );
          return {
            successCount,
            reviewInterval,
            nextReviewDate: addDays(base, reviewInterval),
          };
        })()
      : { successCount: 0, reviewInterval: 0, nextReviewDate: base };

  await db.batch([
    db.update(cards).set(schedule).where(eq(cards.id, card.id)),
    db.insert(cardLogs).values({
      cardId: card.id,
      answerTime,
      nextReviewInterval: schedule.reviewInterval,
    }),
  ]);
  return schedule;
}
