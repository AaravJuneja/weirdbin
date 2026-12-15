import { bindings, defineConfig } from "cf/config";

const localDb = { name: "weirdbin", id: "00000000-0000-0000-0000-000000000000" };
const productionDb = { name: "weirdbin", id: "168e149b-afdc-4f39-9d42-543f9a7f30f6" };

export default defineConfig(({ mode }) => {
  const production = mode === "production";
  return {
    worker: {
      name: "weirdbin",
      entrypoint: "src/index.ts",
      compatibilityDate: "2026-12-11",
      workersDev: !production,
      previewUrls: !production,
      domains: production ? ["weirdbin.squeakyfiddlepro.me"] : [],
      placement: production ? { region: "aws:ap-northeast-1" } : undefined,
      env: {
        DB: bindings.d1(production ? productionDb : localDb),
        REPORT_LIMIT: bindings.rateLimit({ namespace: "25380101", simple: { limit: 12, period: 60 } }),
        TURSO_URL: production ? bindings.secret() : undefined,
        TURSO_AUTH_TOKEN: production ? bindings.secret() : undefined,
      },
    },
  };
});
