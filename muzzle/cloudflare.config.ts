import { bindings, defineConfig, defineWorker } from "cf/config";

/**
 * Vite / cf の mode ごとの設定。
 * - development: ローカル開発（`pnpm dev`）。growl は別ターミナルの `wrangler dev` に dev registry 経由でつながる
 * - dev / prod: `pnpm deploy:dev` / `pnpm deploy:prod`
 * Custom Domain は ins リポジトリの Terraform で管理するため、ここでは設定しない。
 */
const environments = {
  development: {
    name: "inusidian-muzzle",
    growl: "inusidian-growl",
    appBaseUrl: "http://localhost:3000",
  },
  dev: {
    name: "inusidian-muzzle-dev",
    growl: "inusidian-growl-dev",
    appBaseUrl: "https://dev-inusidian.chihuahuawashawasha.com",
  },
  prod: {
    name: "inusidian-muzzle-prod",
    growl: "inusidian-growl-prod",
    appBaseUrl: "https://inusidian.chihuahuawashawasha.com",
  },
} as const;

type Mode = keyof typeof environments;

function resolveMode(mode: string | undefined): Mode {
  if (mode === undefined) return "development";
  if (mode in environments) return mode as Mode;
  throw new Error(
    `Unknown mode "${mode}". Use one of: ${Object.keys(environments).join(", ")}`,
  );
}

export default defineConfig(({ mode }) => {
  const target = environments[resolveMode(mode)];

  return {
    worker: defineWorker({
      name: target.name,
      entrypoint: "vinext/server/fetch-handler",
      compatibilityDate: "2026-12-01",
      compatibilityFlags: ["nodejs_compat"],
      workersDev: false,
      previewUrls: false,
      observability: { enabled: true },
      assets: {
        htmlHandling: "none",
        notFoundHandling: "none",
        runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
      },
      env: {
        ASSETS: bindings.assets(),
        GROWL: bindings.worker({ worker: target.growl }),
        APP_BASE_URL: bindings.text(target.appBaseUrl),
        AUTH0_DOMAIN: bindings.text("chihuahuawashawasha.jp.auth0.com"),
        AUTH0_AUDIENCE: bindings.text("https://api.inusidian.com"),
        AUTH0_CLIENT_ID: bindings.secret(),
        AUTH0_CLIENT_SECRET: bindings.secret(),
        AUTH0_SECRET: bindings.secret(),
      },
    }),
  };
});
