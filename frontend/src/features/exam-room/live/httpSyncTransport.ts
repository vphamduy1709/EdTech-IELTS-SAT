// Cài đặt SyncTransport bằng API thật (T-028), thay MockSyncTransport của spike T-023 (ADR §5).
import { SyncTransportError, type SyncTransport } from "../storage/syncTransport.ts";
import type { AttemptAnchor, SyncAck, SyncInput } from "../storage/syncTypes.ts";
import { getAttemptStatus, syncAttempt } from "./attempt.api.ts";

export class HttpSyncTransport implements SyncTransport {
  sync(attemptId: string, input: SyncInput, options: { keepalive?: boolean } = {}): Promise<SyncAck> {
    return syncAttempt(attemptId, input, options.keepalive ?? false);
  }

  /** Lấy anchor mới qua API-31. Bài đã đóng thì báo `closed` để phòng thi dừng sửa bài. */
  async resume(attemptId: string): Promise<AttemptAnchor> {
    const status = await getAttemptStatus(attemptId);
    if (status.status === "SUBMITTED") {
      throw new SyncTransportError("closed", "Bài làm đã nộp.", 409, "ATTEMPT_CLOSED");
    }
    return {
      attemptId: status.attemptId,
      endsAt: status.endsAt,
      serverNow: status.serverNow,
      closeAt: status.closeAt,
      anchorToken: status.anchorToken,
    };
  }
}
