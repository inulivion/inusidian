import "server-only";

import { api, query } from "@/lib/api";

export async function getLearningHistory() {
  return query(api.stats["learning-history"].$get());
}

export async function getCardDistribution() {
  return query(api.stats["card-distribution"].$get());
}

export async function getStudiedDays(year: number, month: number) {
  return query(
    api.stats["studied-days"].$get({
      query: { year: String(year), month: String(month) },
    }),
  );
}
