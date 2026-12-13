# muzzle

inusidian のフロントエンド。Next.js（App Router）を [vinext](https://github.com/cloudflare/vinext) で Cloudflare Workers 上に載せている。

- 認証は Auth0（`@auth0/nextjs-auth0`）。セッションは暗号化 Cookie
- API（growl）は Service Binding（`env.GROWL`）経由で Hono RPC クライアントから呼ぶ。型は `@growl/*`（`../growl/src`）から `import type` で共有する
- 外部クライアント向けに `/api/*` を growl へそのまま転送する（`src/app/api/[...path]/route.ts`）

## 構成

```
cloudflare.config.ts   # Worker の設定（mode ごとの Worker 名・growl の接続先・vars / secrets）
vite.config.ts         # vinext + Cloudflare Vite plugin
src/
├─ lib/api.ts          # growl の RPC クライアント。query()（Server Component 用）/ toResult()（Server Action 用）
├─ lib/auth0.ts        # Auth0 クライアント
├─ features/*/api.ts      # Server Component から呼ぶ取得処理
├─ features/*/actions.ts  # Server Action
└─ features/*/types.ts    # growl の型から推論したレスポンス / リクエストの型
```

## ローカル開発

`.env` に Auth0 の secrets（`AUTH0_CLIENT_ID` / `AUTH0_CLIENT_SECRET` / `AUTH0_SECRET`）を置く。

```sh
# ターミナル 1: growl（ローカル D1）
pnpm --dir ../growl dev

# ターミナル 2: muzzle（http://localhost:3000）
pnpm dev
```

growl と muzzle は同じ dev registry（`growl/.wrangler/dev-registry`）を使うことで、Service Binding がローカルでもつながる。

## コマンド

```sh
pnpm typecheck     # cf workers types を生成済みであること（pnpm cf-typegen）
pnpm lint
pnpm build         # dev 向けにビルド（.cloudflare/output）

# デプロイ（growl を先にデプロイしておく）
pnpm deploy:dev
pnpm deploy:prod

# secrets の登録（環境ごと。AUTH0_CLIENT_ID / AUTH0_CLIENT_SECRET / AUTH0_SECRET）
pnpm exec cf workers secrets update AUTH0_CLIENT_ID --mode dev
```
