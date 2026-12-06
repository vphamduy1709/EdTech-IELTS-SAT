import { useState } from "react";
import type { MockSyncTransport } from "./storage/mockSyncTransport.ts";
import type { AutosaveController } from "./storage/useAutosave.ts";

/**
 * Bảng đo cho Spike T-023 (bật bằng `?debug=autosave`): thời gian ghi xuống máy, số change chờ gửi,
 * số câu server giả đã nhận và nút giả lập mất mạng. Chỉ dùng để nghiệm thu spike, không phải UI học sinh.
 */
export function AutosaveDebugPanel({ autosave, transport, attemptId }: {
  autosave: AutosaveController;
  transport: MockSyncTransport;
  attemptId: string;
}) {
  const [simulatedOffline, setSimulatedOffline] = useState(!transport.online);
  const { sync } = autosave;

  function toggleNetwork() {
    const offline = !simulatedOffline;
    transport.online = !offline;
    setSimulatedOffline(offline);
    // Giả lập sự kiện của trình duyệt để hàng đợi phản ứng như khi mất/có mạng thật.
    window.dispatchEvent(new Event(offline ? "offline" : "online"));
  }

  return (
    <aside className="exam-debug" aria-label="Đo tự lưu (spike T-023)">
      <strong>Spike T-023 · tự lưu</strong>
      <dl>
        <dt>Bộ nhớ</dt><dd>{autosave.storageMode ?? "—"}</dd>
        <dt>Ghi xuống máy</dt><dd>{autosave.lastWriteMs === null ? "—" : `${autosave.lastWriteMs} ms`}</dd>
        <dt>Hàng đợi</dt><dd>{sync.phase} · {sync.pending} chờ gửi</dd>
        <dt>Server đã nhận</dt><dd>{transport.committed(attemptId).length} câu</dd>
        <dt>Đồng bộ lần cuối</dt><dd>{sync.lastSyncedAt ? new Date(sync.lastSyncedAt).toLocaleTimeString("vi-VN") : "—"}</dd>
        <dt>Khóa sửa</dt><dd>{autosave.locked ? "có" : "không"}</dd>
        {sync.lastError && <><dt>Lỗi</dt><dd>{sync.lastError}</dd></>}
      </dl>
      <button type="button" className="exam-button" onClick={toggleNetwork}>
        {simulatedOffline ? "Bật lại mạng (giả lập)" : "Ngắt mạng (giả lập)"}
      </button>
    </aside>
  );
}
