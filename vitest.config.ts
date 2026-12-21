import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// One test run for the whole repo. `@shared` is the validation and date code
// that both the API and the web app import.
export default defineConfig({
  resolve: {
    alias: { "@shared": fileURLToPath(new URL("./shared/src/index.ts", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["shared/src/**/*.test.ts", "functions/test/**/*.test.ts", "web/src/**/*.test.ts"],
  },
});
