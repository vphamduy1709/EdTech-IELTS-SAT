import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ExamRoomTopBar } from "./ExamRoomTopBar.tsx";
import { OfflineBanner } from "./OfflineBanner.tsx";
import { SubmitConfirmModal, type SubmitDetails } from "./SubmitConfirmModal.tsx";
import "./exam-room.css";

export function ExamRoom({
  candidateName, durationSeconds, details, children, footer,
}: {
  candidateName: string;
  durationSeconds: number;
  details: SubmitDetails;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const [confirming, setConfirming] = useState(false);
  const [submitted, setSubmitted] = useState(false);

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
        onSubmit={() => setConfirming(true)}
      />
      <p className="exam-small-screen">Nên dùng máy tính có kích thước hiển thị từ 1280 × 720.</p>
      <OfflineBanner />
      {children}
      {footer}
      {confirming && (
        <SubmitConfirmModal
          details={details}
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            setSubmitted(true);
          }}
        />
      )}
    </main>
  );
}
