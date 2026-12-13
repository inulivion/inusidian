import { z } from "zod";
import { fieldName, fieldType, MAX_FIELDS, nonBlank, uniqueBy } from "./common";

const deckName = nonBlank(50);
const deckDescription = nonBlank(100);

export const createDeckSchema = z.object({
  deckName,
  deckDescription,
  cardFields: z
    .array(z.object({ fieldName, fieldType }))
    .min(1)
    .max(MAX_FIELDS)
    .superRefine(uniqueBy((f) => f.fieldName, "Duplicate fieldName")),
});

/** デッキ名・説明と既存フィールド名の変更（フィールドの追加・削除はしない） */
export const updateDeckSchema = z.object({
  deckName,
  deckDescription,
  cardFields: z
    .array(z.object({ fieldId: z.number().int().positive(), fieldName }))
    .max(MAX_FIELDS)
    .superRefine(uniqueBy((f) => f.fieldId, "Duplicate fieldId"))
    .default([]),
});

export type CreateDeckInput = z.infer<typeof createDeckSchema>;
export type UpdateDeckInput = z.infer<typeof updateDeckSchema>;
