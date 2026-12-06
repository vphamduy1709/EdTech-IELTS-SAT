import { Monitor } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ExamRoomTopBar } from "./ExamRoomTopBar.tsx";
import { OfflineBanner, ReconnectBanner } from "./OfflineBanner.tsx";
import { SubmitConfirmModal, type SubmitDetails } from "./SubmitConfirmModal.tsx";
import { useExamOffline } from "./useExamOffline.ts";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "./exam-room.css";

/** Trạng thái tự lưu (T-023) mà phòng thi hiển thị. Không truyền thì phòng thi chỉ giữ bài trong phiên (T-022). */
export interface ExamPersistence {
  offline: boolean;
  locked: boolean;
  saveIndicator: { label: string; tone: "ok" | "warning" };
  onSubmitted?: () => void;
}

export function ExamRoom({
  candidateName, durationSeconds, details, part, children, footer, persistence,
}: {
  candidateName: string;
  durationSeconds: number;
  details: SubmitDetails;
  part: { title: string; instruction: string; controls?: ReactNode };
  children: ReactNode;
  footer?: ReactNode;
  persistence?: ExamPersistence;
}) {
  const [confirming, setConfirming] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const browserOffline = useExamOffline();
  const offline = persistence ? persistence.offline : browserOffline;

  if (submitted) {
    return (
      <main className="exam-room exam-completion">
        <section className="exam-completion-card">
          <h1>Đã nộp bài mô phỏng</h1>
          <p>Phiên luyện tập {details.skill} đã kết thúc.</p>
          <Link className="exam-button exam-button--primary" to="/student/classes">Về lớp của tôi</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="exam-room">
      <ExamRoomTopBar
        candidateName={candidateName}
        skill={details.skill}
        durationSeconds={durationSeconds}
        offline={offline}
        saveIndicator={persistence?.saveIndicator}
        onSubmit={() => setConfirming(true)}
      />
      <aside className="exam-small-screen">
        <Monitor size={32} aria-hidden="true" />
        <strong>Phòng thi cần màn hình máy tính</strong>
        <p>Nên dùng máy tính có kích thước hiển thị từ 1280 × 720.</p>
        <Link className="exam-button" to="/student/classes">Về lớp của tôi</Link>
      </aside>
      <OfflineBanner offline={offline} variant={persistence ? "device" : "session"} />
      <ReconnectBanner show={Boolean(persistence?.locked)} />
      <div className="exam-partbar">
        <div>
          <p className="exam-part-title">{part.title}</p>
          <p className="exam-part-instruction" lang="en">{part.instruction}</p>
        </div>
        {part.controls}
      </div>
      {children}
      {footer}
      {confirming && (
        <SubmitConfirmModal
          details={details}
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            setSubmitted(true);
            persistence?.onSubmitted?.();
          }}
        />
      )}
    </main>
  );
}
