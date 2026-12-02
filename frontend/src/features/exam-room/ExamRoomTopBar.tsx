import { useEffect, useState } from "react";

interface ExamRoomTopBarProps {
  candidateName: string;
  skill: "Reading" | "Writing";
  durationSeconds: number;
  onSubmit: () => void;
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

  return (
    <div className={`exam-timer${warning ? " exam-timer--warning" : ""}`}>
      <span role="status">{label}</span>
      <strong role="timer" aria-label="Thời gian còn lại">{minutes}:{seconds}</strong>
    </div>
  );
}

export function ExamRoomTopBar({ candidateName, skill, durationSeconds, onSubmit }: ExamRoomTopBarProps) {
  return (
    <header className="exam-topbar">
      <div className="exam-identity">
        <span className={`exam-skill exam-skill--${skill.toLowerCase()}`}>{skill}</span>
        <div className="exam-candidate">
          <h1>Phòng thi {skill}</h1>
          <p>Thí sinh · {candidateName}</p>
        </div>
      </div>
      <Countdown durationSeconds={durationSeconds} />
      <div className="exam-toolbar">
        <span className="exam-save">Mô phỏng · Lưu tạm trong phiên</span>
        <button type="button" className="exam-button exam-button--primary" onClick={onSubmit}>Nộp bài</button>
      </div>
    </header>
  );
}
