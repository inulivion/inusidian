# growl

inusidian の API。Hono + Drizzle on Cloudflare Workers + D1。muzzle から Service Binding 経由でのみ呼ばれる（`workers_dev: false`）。

## 構成

```
src/
├─ index.ts        # ルート組み立て。AppType（Hono RPC 用の型）を export
├─ env.ts          # Bindings / Variables の型
├─ db/schema.ts    # Drizzle スキーマ（migrations/ はここから生成）
├─ middleware/     # db / auth（Auth0 JWT 検証 + ユーザー自動作成）/ ownership（所有者確認）
├─ routes/         # me / decks / cards / stats
├─ services/       # DB 操作とビジネスロジック
├─ schemas/        # zod のリクエストスキーマ
└─ lib/            # date（JST）/ id / srs（復習間隔）/ validator
```

日時は JST のローカル時刻文字列（`YYYY-MM-DD HH:MM:SS`）で保存し、API では `YYYY-MM-DDTHH:MM:SS` で返す。

## コマンド

```sh
pnpm install
pnpm db:migrate:local   # ローカル D1 にマイグレーション適用
pnpm dev                # wrangler dev（ローカル D1）。muzzle と同じ dev registry を使う
pnpm test               # vitest（Workers ランタイム + ローカル D1）
pnpm typecheck

# スキーマ変更時
pnpm db:generate        # src/db/schema.ts から migrations/ を生成
pnpm cf-typegen         # wrangler.jsonc 変更時に worker-configuration.d.ts を再生成

# デプロイ（dev / prod）
pnpm db:migrate:dev && pnpm deploy:dev
pnpm db:migrate:prod && pnpm deploy:prod
```

## API

すべて `Authorization: Bearer <Auth0 access token>` が必要。`:deckId` 配下は所有者のみアクセスでき、それ以外は 404。

| メソッド             | パス                                                                            | 内容                                                                  |
| -------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| GET                  | `/api/me`                                                                       | ログインユーザー（初回アクセス時に自動作成）                          |
| GET / POST           | `/api/decks`                                                                    | デッキ一覧（cardCount / dueCardCount 付き）/ 作成                     |
| POST                 | `/api/decks/import`                                                             | インポート（旧 Spring 版のエクスポート形式と互換）                    |
| GET / PATCH / DELETE | `/api/decks/:deckId`                                                            | 詳細（フィールド・カード含む）/ 名前・説明・フィールド名の更新 / 削除 |
| GET                  | `/api/decks/:deckId/export`                                                     | エクスポート                                                          |
| GET / POST           | `/api/decks/:deckId/cards`                                                      | カード一覧（`?due=true` で今日の復習対象）/ 作成                      |
| GET / PATCH / DELETE | `/api/decks/:deckId/cards/:cardId`                                              | 詳細（`prevId` / `nextId` 付き）/ 値の更新 / 削除                     |
| POST                 | `/api/decks/:deckId/cards/:cardId/reviews`                                      | `{ result: "success" \| "failure", answerTime }`                      |
| GET                  | `/api/stats/learning-history` / `card-distribution` / `studied-days?year&month` | 統計                                                                  |
