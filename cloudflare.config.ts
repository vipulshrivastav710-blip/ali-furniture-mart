import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "ali-furniture-mart",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-26",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: [
        "/*",
        "!/_next/static/*",
        "!/*/_next/static/*",
        "!/images/*",
        "!/favicon.ico",
      ],
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({
        id: "c8cf9137-b463-4862-ae4f-94a93014e50a",
        name: "ali-furniture-mart-db",
      }),
      // Enable R2 in Cloudflare Dashboard, create bucket `ali-furniture-mart-media`,
      // then uncomment the binding below and redeploy:
      // MEDIA: bindings.r2({
      //   name: "ali-furniture-mart-media",
      // }),
    },
    observability: {
      enabled: true,
      logs: {
        enabled: true,
        headSamplingRate: 1,
      },
      traces: {
        enabled: true,
        headSamplingRate: 0.1,
      },
    },
  }),
});
