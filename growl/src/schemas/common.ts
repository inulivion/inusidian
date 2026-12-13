import { z } from "zod";
import { isDate, isDateTime } from "../lib/date";

/** 空白のみを不可とする文字列 */
export const nonBlank = (max: number) =>
  z
    .string()
    .max(max)
    .refine((s) => s.trim().length > 0, { message: "Must not be blank" });

export const fieldName = nonBlank(50);
export const fieldType = nonBlank(20);

export const dateString = z
  .string()
  .refine(isDate, { message: "Expected YYYY-MM-DD" });
export const dateTimeString = z
  .string()
  .refine(isDateTime, { message: "Expected YYYY-MM-DDTHH:MM:SS" });

/** 配列内で key が重複していないこと */
export const uniqueBy =
  <T>(key: (item: T) => unknown, message: string) =>
  (items: T[], ctx: z.RefinementCtx) => {
    const seen = new Set<unknown>();
    for (const item of items) {
      const k = key(item);
      if (seen.has(k)) {
        ctx.addIssue({ code: "custom", message });
        return;
      }
      seen.add(k);
    }
  };

/** デッキあたりのフィールド数上限（D1 の 1 クエリあたりバインド変数 100 個制限に収めるため） */
export const MAX_FIELDS = 20;
