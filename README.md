# Inusidian ![#chihuahuawashawasha](https://img.shields.io/badge/%23chihuahuawashawasha-000?style=flat)

## ディレクトリ構成

```
inusidian
├─ .github/workflows
├─ growl    # バックエンド（Hono + D1 on Cloudflare Workers）
├─ leash    # スクリプト用
├─ muzzle   # フロントエンド（Next.js on vinext / Cloudflare Workers）
└─ README.md
```

## セットアップ

```sh
pnpm --dir growl install   # prepare で git hook（.githooks/pre-commit）が有効になる
pnpm --dir muzzle install
```

コミット時に `.githooks/pre-commit` が growl / muzzle の staged ファイルを各パッケージの Prettier で整形する。

## ローカル開発

```sh
pnpm --dir growl db:migrate:local
pnpm --dir growl dev    # ターミナル 1
pnpm --dir muzzle dev   # ターミナル 2（http://localhost:3000）
```

## コマンド

```
docker exec -it inusidian-db mysql -u root -ppass

docker exec -it inusidian-db mysql -u user -ppass

docker logs -f inusidian-api

curl http://localhost:5000/v2/inusidian/tags/list

docker pull localhost:5000/inusidian:api-1.6.0
```
