import { AlarmClock, BookOpenCheck, CircleCheck, Clock, CloudOff, Send } from "lucide-react";
import { useRemainingSeconds } from "./useRemainingSeconds.ts";

interface ExamRoomTopBarProps {
  candidateName: string;
  skill: "Reading" | "Writing";
  durationSeconds: number;
  onSubmit: () => void;
  offline?: boolean;
  /** Trạng thái lưu thật (T-023). Không truyền thì giữ chữ mô phỏng của T-022. */
  saveIndicator?: { label: string; tone: "ok" | "warning" };
  /** Số giây còn lại do phòng thi tính (T-028, theo giờ server). Không truyền thì tự đếm từ durationSeconds. */
  remainingSeconds?: number;
  /** Phòng thi thật: bỏ chữ "mô phỏng". */
  live?: boolean;
}

function SelfTimedCountdown({ durationSeconds }: { durationSeconds: number }) {
  return <Countdown remaining={useRemainingSeconds(durationSeconds)} />;
}

// AC: AC1-US-TAKE-04
function Countdown({ remaining, live = false }: { remaining: number; live?: boolean }) {
  const warning = remaining <= 300;
  const label = remaining === 0 ? (live ? "Hết giờ" : "Hết giờ mô phỏng") : warning ? "Sắp hết giờ" : "Thời gian còn lại";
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

export function ExamRoomTopBar({
  candidateName, skill, durationSeconds, onSubmit, offline = false, saveIndicator, remainingSeconds, live = false,
}: ExamRoomTopBarProps) {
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
      {remainingSeconds === undefined
        ? <SelfTimedCountdown durationSeconds={durationSeconds} />
        : <Countdown remaining={remainingSeconds} live={live} />}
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
