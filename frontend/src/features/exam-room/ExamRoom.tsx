import { Monitor } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ExamRoomTopBar } from "./ExamRoomTopBar.tsx";
import { useRemainingSeconds } from "./useRemainingSeconds.ts";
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
  /** Phòng thi mô phỏng: gọi sau khi học sinh xác nhận nộp. */
  onSubmitted?: () => void;
  /**
   * Phòng thi thật (T-028): nộp bài qua API-30. Resolve thì trang cha chuyển sang màn đã nộp;
   * reject thì hộp thoại giữ nguyên và hiện lỗi để học sinh thử lại.
   */
  submit?: () => Promise<void>;
  /** Mốc kết thúc theo `performance.now()`, suy từ `endsAt`/`serverNow` của server (NFR-TIME-01). */
  endsAt?: number;
  /** Đồng hồ về 0: trang cha khóa bài và tự nộp (FR-TAKE-09). */
  onTimeUp?: () => void;
  /** Thông báo thêm dưới thanh trên cùng (hết giờ, hết phiên đăng nhập…). */
  notice?: ReactNode;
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
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const browserOffline = useExamOffline();
  const offline = persistence ? persistence.offline : browserOffline;
  const live = persistence?.endsAt !== undefined;
  const remaining = useRemainingSeconds(durationSeconds, persistence?.endsAt, persistence?.onTimeUp);

  async function confirmSubmit() {
    if (!persistence?.submit) {
      setConfirming(false);
      setSubmitted(true);
      persistence?.onSubmitted?.();
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await persistence.submit();
    } catch (error) {
      setSubmitError(error instanceof Error && error.message ? error.message : "Chưa nộp được bài. Hãy thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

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
        remainingSeconds={remaining}
        live={live}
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
      <OfflineBanner offline={offline} variant={persistence ? "device" : "session"} nearDeadline={live && remaining <= 300} />
      {persistence?.notice}
      <ReconnectBanner show={Boolean(persistence?.locked) && !persistence?.notice && remaining > 0} />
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
          live={Boolean(persistence?.submit)}
          busy={submitting}
          error={submitError}
          onCancel={() => { setConfirming(false); setSubmitError(null); }}
          onConfirm={() => void confirmSubmit()}
        />
      )}
    </main>
  );
}
