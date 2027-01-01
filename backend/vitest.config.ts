import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Các test dùng chung một database và TRUNCATE trước mỗi case, nên phải chạy tuần tự.
    fileParallelism: false,
    // CI runner có thể mất hơn 5/10 giây cho một test/hook DB. Timeout giữa chừng
    // không hủy query đang chạy, khiến resetDb chồng lên test kế tiếp.
    testTimeout: 30_000,
    hookTimeout: 30_000,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.ts"],
      exclude: ["src/server.ts", "src/test/**", "src/**/__tests__/**", "src/**/*.test.ts", "src/types/**"],
    },
  },
});
