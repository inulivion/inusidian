"use server";

import { api, toResult } from "@/lib/api";

/** カレンダーの月切り替え用（クライアントから呼ぶ） */
export async function fetchStudiedDays(year: number, month: number) {
  return toResult(
    api.stats["studied-days"].$get({
      query: { year: String(year), month: String(month) },
    }),
  );
}
