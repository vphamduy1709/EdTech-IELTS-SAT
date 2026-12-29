// Đồng hồ trôi đơn điệu (monotonic) cho từng change, theo API contract v1.1 §7.2 "Anchor".
// Client không gửi giờ máy: mỗi change mang `anchorToken` (server ký) + `elapsedMs` tính bằng
// `performance.now()` kể từ lúc nhận anchor; server tự suy ra clientTs = giờ phát anchor + elapsedMs.
// `performance.now()` không bị ảnh hưởng khi người dùng chỉnh đồng hồ máy, nhưng bị reset khi tải lại
// trang. Vì vậy anchor KHÔNG được lưu để dùng lại sau khi tải lại: phải xin anchor mới (API-28/31).

export interface ElapsedStamp {
  anchorToken: string;
  elapsedMs: number;
}

export class ElapsedClock {
  private anchorToken: string | null = null;
  private receivedAt = 0;
  private readonly now: () => number;

  constructor(now: () => number = () => performance.now()) {
    this.now = now;
  }

  /** Gắn anchor mới nhận từ server. `null` nghĩa là không còn được sửa bài (hết giờ / bài đã đóng). */
  setAnchor(anchorToken: string | null, receivedAt: number = this.now()): void {
    // `receivedAt` cho phép gắn anchor của API-28 đúng lúc phản hồi về, dù hook được dựng sau đó.
    this.anchorToken = anchorToken;
    this.receivedAt = receivedAt;
  }

  get hasAnchor(): boolean {
    return this.anchorToken !== null;
  }

  /** Đóng dấu một change. Trả `null` khi chưa có anchor đáng tin: UI phải khóa chỉnh sửa. */
  stamp(): ElapsedStamp | null {
    if (this.anchorToken === null) return null;
    return { anchorToken: this.anchorToken, elapsedMs: Math.max(0, Math.round(this.now() - this.receivedAt)) };
  }
}
