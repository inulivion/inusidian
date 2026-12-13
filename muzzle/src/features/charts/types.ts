import type { InferResponseType } from "hono/client";
import type { api } from "@/lib/api";

type Stats = typeof api.stats;

export type LearningHistoryEntry = InferResponseType<
  Stats["learning-history"]["$get"],
  200
>[number];

export type CardSuccessDistributionEntry = InferResponseType<
  Stats["card-distribution"]["$get"],
  200
>[number];
