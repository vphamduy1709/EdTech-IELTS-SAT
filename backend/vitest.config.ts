import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Các test dùng chung một database và TRUNCATE trước mỗi case, nên phải chạy tuần tự.
    fileParallelism: false,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.ts"],
      exclude: ["src/server.ts", "src/test/**", "src/**/*.test.ts", "src/types/**"],
    },
  },
});
