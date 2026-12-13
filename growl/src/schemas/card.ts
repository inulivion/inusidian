import { z } from "zod";
import { MAX_FIELDS, nonBlank, uniqueBy } from "./common";

const cardValues = z
  .array(
    z.object({
      cardFieldId: z.number().int().positive(),
      content: nonBlank(255),
    }),
  )
  .min(1)
  .max(MAX_FIELDS)
  .superRefine(uniqueBy((v) => v.cardFieldId, "Duplicate cardFieldId"));

export const createCardSchema = z.object({ values: cardValues });
export const updateCardSchema = z.object({ values: cardValues });

export const listCardsQuerySchema = z.object({
  /** true のとき今日が復習日のカードのみ返す */
  due: z.enum(["true", "false"]).optional(),
});

export const reviewSchema = z.object({
  result: z.enum(["success", "failure"]),
  /** 回答にかかった秒数 */
  answerTime: z.number().nonnegative().finite(),
});

export type CardValuesInput = z.infer<typeof cardValues>;
export type ReviewInput = z.infer<typeof reviewSchema>;
