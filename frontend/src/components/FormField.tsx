import { Children, cloneElement, isValidElement } from "react";
import type { ReactElement, ReactNode } from "react";

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  /** Có className thì màn đó tự định kiểu bằng CSS, bỏ style mặc định bên dưới. */
  className?: string;
  children: ReactNode;
}

/**
 * Nhãn + ô nhập + lỗi gắn đúng ô (aria-invalid, aria-describedby).
 * Lỗi hiển thị ngay tại ô tương ứng theo FR-AUTH-01 / BR-AUTH-03.
 */
export function FormField({ id, label, error, hint, className, children }: FormFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;

  const input = Children.only(children);
  const control = isValidElement(input)
    ? cloneElement(input as ReactElement<Record<string, unknown>>, {
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })
    : input;

  const plain = className === undefined;

  return (
    <div className={className} style={plain ? { marginBottom: 16 } : undefined}>
      <label htmlFor={id} style={plain ? { display: "block", fontWeight: 600, marginBottom: 4 } : undefined}>
        {label}
      </label>
      {control}
      {hint && (
        <p id={hintId} style={plain ? { color: "#475569", margin: "4px 0 0", fontSize: 14 } : undefined}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" style={plain ? { color: "#b91c1c", margin: "4px 0 0", fontSize: 14 } : undefined}>
          {error}
        </p>
      )}
    </div>
  );
}
