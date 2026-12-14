import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.js"],
    // antd renders slowly in jsdom; give user-event flows room.
    testTimeout: 15_000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{js,jsx}"],
      exclude: ["src/main.jsx"],
      reporter: ["text", "lcov"],
      // Untested code fails CI. Don't lower these to get a green build; write the missing tests.
      thresholds: { statements: 95, branches: 95, functions: 90, lines: 95 },
    },
  },
});
