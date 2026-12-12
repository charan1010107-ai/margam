import { defineConfig } from "vitest/config";
import path from "node:path";

try {
  process.loadEnvFile(".env");
} catch {
  // .env optional in CI when env vars are injected
}

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    testTimeout: 15000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
