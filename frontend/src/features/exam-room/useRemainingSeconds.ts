import { useEffect, useRef, useState } from "react";

const secondsUntil = (target: number) => Math.max(0, Math.ceil((target - performance.now()) / 1000));

/**
 * Số giây còn lại tới `endsAt` (mốc theo `performance.now()`, suy từ `endsAt`/`serverNow` của server nên không bị
 * ảnh hưởng khi học sinh chỉnh đồng hồ máy — NFR-TIME-01). Không có `endsAt` thì đếm `durationSeconds` từ lúc mở
 * (phòng thi mô phỏng T-022). Gọi `onTimeUp` đúng một lần khi về 0.
 */
// AC: AC3-US-TAKE-01, AC1-US-TAKE-04
export function useRemainingSeconds(durationSeconds: number, endsAt?: number, onTimeUp?: () => void): number {
  const [remaining, setRemaining] = useState(() => (endsAt === undefined ? durationSeconds : secondsUntil(endsAt)));
  const timeUp = useRef(onTimeUp);
  timeUp.current = onTimeUp;

  useEffect(() => {
    const target = endsAt ?? performance.now() + durationSeconds * 1000;
    let fired = false;
    const tick = () => {
      const seconds = secondsUntil(target);
      setRemaining(seconds);
      if (seconds > 0) return;
      window.clearInterval(interval);
      if (!fired) {
        fired = true;
        timeUp.current?.();
      }
    };
    const interval = window.setInterval(tick, 250);
    if (endsAt !== undefined) tick();
    return () => window.clearInterval(interval);
  }, [durationSeconds, endsAt]);

  return remaining;
}
