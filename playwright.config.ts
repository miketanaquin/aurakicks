import { defineConfig } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";

const port = process.env.AURAKICKS_TEST_PORT || "3411";
const baseURL = "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL,
    viewport: { width: 1440, height: 1000 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    channel: process.env.AURAKICKS_BROWSER === "edge" ? "msedge" : undefined,
  },
  webServer:
    process.env.AURAKICKS_EXTERNAL_SERVER === "true"
      ? undefined
      : {
          command: "npm run dev -- --hostname 127.0.0.1 --port " + port,
          url: baseURL,
          reuseExistingServer: false,
          timeout: 120000,
          env: {
            AURAKICKS_DB_PATH: join(
              tmpdir(),
              "aurakicks-e2e-" + Date.now() + ".sqlite",
            ),
            NEXT_PUBLIC_SUPABASE_URL: "",
            NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
            CHECKOUT_MODE: "mock",
          },
        },
});
