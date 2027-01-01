import { Send } from "lucide-react";
import { useEffect, useRef } from "react";

export type SubmitDetails =
  | { skill: "Reading"; unanswered: number; flagged: number }
  | { skill: "Writing"; words: number; minWords: number };

// AC: AC1-US-TAKE-07, AC6-US-TAKE-07
export function SubmitConfirmModal({
  details, onCancel, onConfirm, live = false, busy = false, error = null,
}: {
  details: SubmitDetails;
  onCancel: () => void;
  onConfirm: () => void;
  /** Phòng thi thật (T-028): nộp qua API-30, có trạng thái đang nộp và lỗi. */
  live?: boolean;
  busy?: boolean;
  error?: string | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="exam-modal"
      aria-labelledby="exam-submit-title"
      aria-describedby="exam-submit-details"
      onCancel={(event) => { event.preventDefault(); if (!busy) onCancel(); }}
    >
      <div className="exam-modal-body">
        <span className="exam-modal-icon"><Send size={20} aria-hidden="true" /></span>
        <h2 id="exam-submit-title">Nộp bài {details.skill}?</h2>
        <p id="exam-submit-details">
          {details.skill === "Reading" ? (
            <>Còn <strong>{details.unanswered} câu chưa trả lời</strong> và <strong>{details.flagged} câu đánh dấu xem lại</strong>.</>
          ) : (
            <>Bài viết có <strong>{details.words} / {details.minWords} từ</strong> tối thiểu.
              {details.words < details.minWords && " Bài viết chưa đạt số từ tối thiểu. Bạn vẫn có thể nộp bài."}</>
          )}
          {" "}Sau khi nộp bạn không sửa được {live ? "bài làm" : "bài mô phỏng"}.
        </p>
        {error && <p className="exam-modal-error" role="alert">{error}</p>}
      </div>
      <div className="exam-modal-actions">
        <button type="button" className="exam-button exam-button--secondary" onClick={onCancel} disabled={busy} autoFocus>Làm tiếp</button>
        <button type="button" className="exam-button exam-button--primary" onClick={onConfirm} disabled={busy} aria-busy={busy}>
          {busy ? "Đang nộp…" : error ? "Thử nộp lại" : "Nộp bài"}
        </button>
      </div>
    </dialog>
  );
}
