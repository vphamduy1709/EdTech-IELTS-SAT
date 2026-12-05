import { WifiOff } from "lucide-react";

export function OfflineBanner({ offline }: { offline: boolean }) {
  return offline ? (
    <div className="exam-banner" role="status">
      <WifiOff size={20} aria-hidden="true" />
      <p><strong>Đang offline</strong> · Bài làm được giữ trong phiên này. Hãy giữ trang đang mở.</p>
    </div>
  ) : null;
}
