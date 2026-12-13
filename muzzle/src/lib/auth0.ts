import { env } from "cloudflare:workers";
import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { NextResponse } from "next/server";

// ユーザーは growl が初回の API 呼び出し時に作成するので、ログイン後はリダイレクトするだけ
export const auth0 = new Auth0Client({
  domain: env.AUTH0_DOMAIN,
  clientId: env.AUTH0_CLIENT_ID,
  clientSecret: env.AUTH0_CLIENT_SECRET,
  secret: env.AUTH0_SECRET,
  appBaseUrl: env.APP_BASE_URL,
  authorizationParameters: {
    audience: env.AUTH0_AUDIENCE,
  },

  async onCallback(error) {
    const path = error ? "/error/access-denied" : "/home";
    return NextResponse.redirect(new URL(path, env.APP_BASE_URL));
  },
});
