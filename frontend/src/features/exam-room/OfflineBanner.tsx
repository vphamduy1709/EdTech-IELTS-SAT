import { useEffect, useState } from "react";

export function OfflineBanner() {
  const [offline, setOffline] = useState(() => !navigator.onLine);

  useEffect(() => {
    function update() {
      setOffline(!navigator.onLine);
    }
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return offline ? (
    <p className="exam-banner" role="status">Đang offline · Bài làm được giữ trong phiên này. Hãy giữ trang đang mở.</p>
  ) : null;
}
