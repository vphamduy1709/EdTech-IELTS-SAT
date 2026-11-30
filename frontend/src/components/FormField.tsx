import { Children, cloneElement, isValidElement } from "react";
import type { ReactElement, ReactNode } from "react";

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

/**
 * Nhãn + ô nhập + lỗi gắn đúng ô (aria-invalid, aria-describedby).
 * Lỗi hiển thị ngay tại ô tương ứng theo FR-AUTH-01 / BR-AUTH-03.
 */
export function FormField({ id, label, error, hint, children }: FormFieldProps) {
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

  return (
    <div style={{ marginBottom: 16 }}>
      <label htmlFor={id} style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>
        {label}
      </label>
      {control}
      {hint && (
        <p id={hintId} style={{ color: "#475569", margin: "4px 0 0", fontSize: 14 }}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" style={{ color: "#b91c1c", margin: "4px 0 0", fontSize: 14 }}>
          {error}
        </p>
      )}
    </div>
  );
}
