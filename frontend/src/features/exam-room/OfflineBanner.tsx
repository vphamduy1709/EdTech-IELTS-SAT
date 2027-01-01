import { AlarmClock, RefreshCw, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";

/**
 * `session`: phòng thi mô phỏng T-022, bài chỉ nằm trong phiên.
 * `device`: đã có tự lưu trên máy (T-023), dùng đúng chữ của thiết kế đã chốt.
 */
// AC: AC2-US-TAKE-05, AC7-US-TAKE-05
export function OfflineBanner({ offline, variant = "session", nearDeadline = false }: {
  offline: boolean;
  variant?: "session" | "device";
  /** Offline và còn dưới 5 phút: bài chỉ được tính nếu đồng bộ trước giờ kết thúc + 30 giây (NFR-REL-02). */
  nearDeadline?: boolean;
}) {
  if (!offline) return null;
  if (variant === "device" && nearDeadline) {
    return (
      <div className="exam-banner exam-banner--urgent" role="alert">
        <AlarmClock size={20} aria-hidden="true" />
        <p><strong>Cần kết nối lại trước khi hết giờ để bài làm được tính</strong> · Bài vẫn được lưu trên máy, nhưng chỉ được tính khi đồng bộ được lên hệ thống.</p>
      </div>
    );
  }
  return variant === "device" ? (
    <div className="exam-banner" role="status">
      <WifiOff size={20} aria-hidden="true" />
      <p><strong>Đang offline – bài vẫn được lưu trên máy</strong> · Có mạng lại thì bài tự đồng bộ, không cần làm gì.</p>
    </div>
  ) : (
    <div className="exam-banner" role="status">
      <WifiOff size={20} aria-hidden="true" />
      <p><strong>Đang offline</strong> · Bài làm được giữ trong phiên này. Hãy giữ trang đang mở.</p>
    </div>
  );
}

/** Đã khôi phục bài trên máy nhưng chưa có mốc giờ từ server: khóa sửa bài cho tới khi kết nối lại. */
export function ReconnectBanner({ show, delayMs = 800 }: { show: boolean; delayMs?: number }) {
  // Lúc mở trang, anchor thường về sau vài chục ms: chờ một chút để banner không nháy lên rồi tắt.
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!show) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [show, delayMs]);
  return show && visible ? (
    <div className="exam-banner" role="status">
      <RefreshCw size={20} aria-hidden="true" />
      <p><strong>Đang kết nối lại</strong> · Bài làm đã được khôi phục trên máy. Bạn có thể sửa tiếp khi có mạng trở lại.</p>
    </div>
  ) : null;
}
