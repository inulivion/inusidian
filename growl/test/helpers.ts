import { env } from "cloudflare:workers";
import { Jwt } from "hono/utils/jwt";
import { vi } from "vitest";
import app from "../src";

const KID = "test-key";
const keyPair = (await crypto.subtle.generateKey(
  {
    name: "RSASSA-PKCS1-v1_5",
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: "SHA-256",
  },
  true,
  ["sign", "verify"],
)) as CryptoKeyPair;
const publicJwk = {
  ...((await crypto.subtle.exportKey("jwk", keyPair.publicKey)) as JsonWebKey),
  kid: KID,
  alg: "RS256",
};
const privateJwk = {
  ...((await crypto.subtle.exportKey("jwk", keyPair.privateKey)) as JsonWebKey),
  kid: KID,
  alg: "RS256",
};

/** Auth0 の JWKS エンドポイントをテスト用の公開鍵で差し替える */
export function mockJwks() {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url === new URL(".well-known/jwks.json", env.AUTH0_ISSUER).href) {
      return Response.json({ keys: [publicJwk] });
    }
    throw new Error(`Unexpected fetch: ${url}`);
  });
}

export async function tokenFor(
  email: string,
  overrides: Record<string, unknown> = {},
) {
  const now = Math.floor(Date.now() / 1000);
  return Jwt.sign(
    {
      iss: env.AUTH0_ISSUER,
      aud: [env.AUTH0_AUDIENCE, `${env.AUTH0_ISSUER}userinfo`],
      sub: `auth0|${email}`,
      iat: now,
      exp: now + 600,
      "http://claim/email": email,
      ...overrides,
    },
    privateJwk,
    "RS256",
  );
}

let seq = 0;
/** テストごとに独立したユーザーとして API を呼ぶクライアント */
export async function asUser(
  email = `user${++seq}-${crypto.randomUUID()}@example.com`,
) {
  const token = await tokenFor(email);
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await app.request(
      `/api${path}`,
      {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      env,
    );
    const text = await res.text();
    // biome-ignore lint: テスト用に any で返す
    const json: any = text ? JSON.parse(text) : null;
    return { status: res.status, json };
  };
  return {
    email,
    get: (path: string) => call("GET", path),
    post: (path: string, body?: unknown) => call("POST", path, body),
    patch: (path: string, body?: unknown) => call("PATCH", path, body),
    delete: (path: string) => call("DELETE", path),
  };
}

export async function createDeck(user: Awaited<ReturnType<typeof asUser>>) {
  const res = await user.post("/decks", {
    deckName: "英単語",
    deckDescription: "TOEIC",
    cardFields: [
      { fieldName: "表", fieldType: "text" },
      { fieldName: "裏", fieldType: "text" },
    ],
  });
  if (res.status !== 201) throw new Error(JSON.stringify(res.json));
  return res.json as {
    id: string;
    cardFields: { id: number; fieldName: string }[];
  };
}

export async function createCard(
  user: Awaited<ReturnType<typeof asUser>>,
  deck: Awaited<ReturnType<typeof createDeck>>,
  front: string,
  back: string,
) {
  const [f1, f2] = deck.cardFields;
  const res = await user.post(`/decks/${deck.id}/cards`, {
    values: [
      { cardFieldId: f1!.id, content: front },
      { cardFieldId: f2!.id, content: back },
    ],
  });
  if (res.status !== 201) throw new Error(JSON.stringify(res.json));
  return res.json as { id: string; nextReviewDate: string };
}
