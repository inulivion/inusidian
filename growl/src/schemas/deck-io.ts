import { z } from "zod";
import {
  dateString,
  dateTimeString,
  fieldName,
  fieldType,
  MAX_FIELDS,
  nonBlank,
  uniqueBy,
} from "./common";

/** エクスポート/インポート形式（旧 Spring 版 DeckIoDTO と互換） */
export const deckIoSchema = z.object({
  deckInfo: z.object({
    deckName: nonBlank(50),
    deckDescription: nonBlank(100),
    createdAt: dateTimeString.nullish(),
    updatedAt: dateTimeString.nullish(),
    cardFields: z
      .array(z.object({ fieldName, fieldType }))
      .min(1)
      .max(MAX_FIELDS)
      .superRefine(uniqueBy((f) => f.fieldName, "Duplicate fieldName")),
  }),
  cards: z
    .array(
      z.object({
        successCount: z.number().int().min(0).nullish(),
        reviewInterval: z.number().int().min(0).nullish(),
        nextReviewDate: dateString.nullish(),
        cardCreatedAt: dateTimeString.nullish(),
        cardUpdatedAt: dateTimeString.nullish(),
        fieldValues: z
          .array(
            z.object({ fieldName: z.string(), content: z.string().max(255) }),
          )
          .superRefine(
            uniqueBy((v) => v.fieldName, "Duplicate fieldName in fieldValues"),
          ),
        cardLogs: z
          .array(
            z.object({
              answerTime: z.number().nonnegative(),
              nextReviewInterval: z.number().int(),
              createdAt: dateTimeString.nullish(),
            }),
          )
          .default([]),
      }),
    )
    .max(10_000),
});

export type DeckIo = z.infer<typeof deckIoSchema>;
export type DeckIoInput = z.input<typeof deckIoSchema>;
