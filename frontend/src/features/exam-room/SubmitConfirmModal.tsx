import { useEffect, useRef } from "react";

export type SubmitDetails =
  | { skill: "Reading"; unanswered: number }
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
      <h2 id="exam-submit-title">Xác nhận nộp bài</h2>
      <div id="exam-submit-details">
        {details.skill === "Reading" ? (
          <p>Bạn còn <strong>{details.unanswered} câu chưa trả lời</strong>.</p>
        ) : (
          <>
            <p>Số từ hiện tại / tối thiểu <strong>{details.words} / {details.minWords} từ</strong></p>
            {details.words < details.minWords && <p className="exam-under-minimum">Bài viết chưa đạt số từ tối thiểu. Bạn vẫn có thể nộp bài.</p>}
          </>
        )}
        <p>Bài làm sẽ kết thúc khi bạn xác nhận nộp mô phỏng.</p>
      </div>
      <div className="exam-modal-actions">
        <button type="button" className="exam-button" onClick={onCancel} autoFocus>Tiếp tục làm bài</button>
        <button type="button" className="exam-button exam-button--primary" onClick={onConfirm}>Xác nhận nộp bài</button>
      </div>
    </dialog>
  );
}
