import "server-only";

import { env } from "cloudflare:workers";
import { DetailedError, hc, parseResponse } from "hono/client";
import type { ClientResponse } from "hono/client";
import { notFound, redirect, unstable_rethrow } from "next/navigation";
import type { AppType } from "@growl/index";
import { auth0 } from "@/lib/auth0";

const TIMEOUT_MS = 10_000;

async function getAccessToken(): Promise<string> {
  try {
    const { token } = await auth0.getAccessToken();
    return token;
  } catch {
    redirect("/auth/login");
  }
}

/**
 * growl の RPC クライアント。Service Binding（env.GROWL）経由で呼ぶため、
 * ベース URL のホスト名は使われない。
 */
export const api = hc<AppType>("https://growl.internal", {
  fetch: (input: RequestInfo | URL, init?: RequestInit) =>
    env.GROWL.fetch(input, {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  headers: async () => ({
    Authorization: `Bearer ${await getAccessToken()}`,
  }),
}).api;

type Parsed<T extends ClientResponse<unknown>> = Awaited<
  ReturnType<typeof parseResponse<T>>
>;

/**
 * Server Component 用。成功時はレスポンスの本文を返す。
 * 404 は notFound()、401 はログインへリダイレクトし、それ以外は例外を投げる。
 */
export async function query<T extends ClientResponse<unknown>>(
  response: Promise<T>,
): Promise<Parsed<T>> {
  try {
    return (await parseResponse(response)) as Parsed<T>;
  } catch (error) {
    if (error instanceof DetailedError) {
      if (error.statusCode === 404) notFound();
      if (error.statusCode === 401) redirect("/auth/login");
    }
    throw error;
  }
}

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

/**
 * Server Action 用。例外を投げずに結果を返す（本番では Server Action の例外の内容がクライアントに届かないため）。
 */
export async function toResult<T extends ClientResponse<unknown>>(
  response: Promise<T>,
): Promise<ActionResult<Parsed<T>>> {
  try {
    return { ok: true, data: (await parseResponse(response)) as Parsed<T> };
  } catch (error) {
    unstable_rethrow(error);
    console.error(error);
    return { ok: false, message: errorMessage(error) };
  }
}

function errorMessage(error: unknown): string {
  if (error instanceof DetailedError) {
    const data: unknown = error.detail?.data;
    if (data && typeof data === "object" && "message" in data) {
      return String(data.message);
    }
    return error.message;
  }
  return "通信に失敗しました";
}
