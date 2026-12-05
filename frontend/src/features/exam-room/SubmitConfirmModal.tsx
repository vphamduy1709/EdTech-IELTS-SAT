import { Send } from "lucide-react";
import { useEffect, useRef } from "react";

export type SubmitDetails =
  | { skill: "Reading"; unanswered: number; flagged: number }
  | { skill: "Writing"; words: number; minWords: number };

export function SubmitConfirmModal({
  details, onCancel, onConfirm,
}: {
  details: SubmitDetails;
  onCancel: () => void;
  onConfirm: () => void;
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
      onCancel={(event) => { event.preventDefault(); onCancel(); }}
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
          {" "}Sau khi nộp bạn không sửa được bài mô phỏng.
        </p>
      </div>
      <div className="exam-modal-actions">
        <button type="button" className="exam-button exam-button--secondary" onClick={onCancel} autoFocus>Làm tiếp</button>
        <button type="button" className="exam-button exam-button--primary" onClick={onConfirm}>Nộp bài</button>
      </div>
    </dialog>
  );
}
