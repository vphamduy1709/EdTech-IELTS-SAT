import type { Prisma } from "@prisma/client";

/**
 * Giờ dùng cho mọi quyết định của AttemptManagement (NFR-TIME-01). Đọc sau khi đã khóa Attempt,
 * nên dùng clock_timestamp() (giờ thực lúc gọi) thay vì now() (giờ bắt đầu transaction).
 * Test có thể truyền clock khác qua createApp để điều khiển thời gian.
 */
export interface AttemptClock {
  now(db: Prisma.TransactionClient): Promise<Date>;
}

export const dbClock: AttemptClock = {
  async now(db) {
    const [row] = await db.$queryRaw<Array<{ now: Date }>>`SELECT clock_timestamp() AS now`;
    return row.now;
  },
};
