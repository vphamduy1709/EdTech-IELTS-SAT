import { AlarmClock, BookOpenCheck, CircleCheck, Clock, CloudOff, Send } from "lucide-react";
import { useEffect, useState } from "react";

interface ExamRoomTopBarProps {
  candidateName: string;
  skill: "Reading" | "Writing";
  durationSeconds: number;
  onSubmit: () => void;
  offline?: boolean;
  /** Trạng thái lưu thật (T-023). Không truyền thì giữ chữ mô phỏng của T-022. */
  saveIndicator?: { label: string; tone: "ok" | "warning" };
}

function Countdown({ durationSeconds }: { durationSeconds: number }) {
  const [remaining, setRemaining] = useState(durationSeconds);

  useEffect(() => {
    const endsAt = performance.now() + durationSeconds * 1000;
    const interval = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((endsAt - performance.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) window.clearInterval(interval);
    }, 250);
    return () => window.clearInterval(interval);
  }, [durationSeconds]);

  const warning = remaining <= 300;
  const label = remaining === 0 ? "Hết giờ mô phỏng" : warning ? "Sắp hết giờ" : "Thời gian còn lại";
  const minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
  const seconds = String(remaining % 60).padStart(2, "0");

  const TimerIcon = warning ? AlarmClock : Clock;

  return (
    <div className={`exam-timer${warning ? " exam-timer--warning" : ""}`}>
      <TimerIcon size={16} aria-hidden="true" />
      <strong role="timer" aria-label="Thời gian còn lại">{minutes}:{seconds}</strong>
      <span className="exam-timer-caption" aria-hidden="true">{remaining ? "còn lại" : "hết giờ"}</span>
      <span className="exam-sr-only" role="status">{label}</span>
    </div>
  );
}

export function ExamRoomTopBar({ candidateName, skill, durationSeconds, onSubmit, offline = false, saveIndicator }: ExamRoomTopBarProps) {
  const warning = saveIndicator ? saveIndicator.tone === "warning" : offline;
  const label = saveIndicator?.label ?? (offline ? "Lưu tạm trong phiên" : "Mô phỏng · Lưu tạm trong phiên");
  return (
    <header className="exam-topbar">
      <div className="exam-identity">
        <span className="exam-brand"><span className="exam-brand-icon"><BookOpenCheck size={16} aria-hidden="true" /></span>IELTS Prep</span>
        <div className="exam-candidate">
          <h1 className="exam-sr-only">Phòng thi {skill}</h1>
          <p className="exam-candidate-name" title={candidateName}>{candidateName}</p>
          <p>Thí sinh</p>
        </div>
      </div>
      <Countdown durationSeconds={durationSeconds} />
      <div className="exam-toolbar">
        <span className={warning ? "exam-save exam-save--offline" : "exam-save"}>
          {warning ? <CloudOff size={16} aria-hidden="true" /> : <CircleCheck size={16} aria-hidden="true" />}
          {label}
        </span>
        <button type="button" className="exam-button exam-button--primary" onClick={onSubmit}>
          <Send size={16} aria-hidden="true" /> Nộp bài
        </button>
      </div>
    </header>
  );
}
