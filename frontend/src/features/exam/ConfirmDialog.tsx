import { useEffect, useId, useRef } from "react";

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Hộp xác nhận dạng modal: Esc hoặc nút Hủy đóng lại, focus vào nút an toàn khi mở. */
export function ConfirmDialog({ title, message, confirmLabel, cancelLabel = "Hủy", danger, onConfirm, onCancel }: ConfirmDialogProps) {
  const titleId = useId();
  const messageId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="exam-dialog-backdrop">
      <div role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={messageId} className="exam-dialog">
        <h2 id={titleId} style={{ fontSize: "1.125rem" }}>{title}</h2>
        <p id={messageId} className="exam-sub">{message}</p>
        <div className="exam-dialog-actions">
          <button ref={cancelRef} type="button" className="exam-btn" onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className={`exam-btn ${danger ? "exam-btn-danger" : "exam-btn-primary"}`} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
