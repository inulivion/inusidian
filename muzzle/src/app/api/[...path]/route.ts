import { env } from "cloudflare:workers";

/**
 * 外部クライアント（iOS など）からの /api/* を Service Binding で growl に転送する。
 * 認証は growl が Authorization ヘッダーの Bearer トークンで行う。
 */
function forward(request: Request): Promise<Response> {
  return env.GROWL.fetch(new Request(request.url, request));
}

export {
  forward as GET,
  forward as POST,
  forward as PUT,
  forward as PATCH,
  forward as DELETE,
};
