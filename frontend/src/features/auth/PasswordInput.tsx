import { useState, type ComponentProps } from "react";

/** Ô mật khẩu có nút hiện/ẩn. Nhận mọi thuộc tính của `input`, gồm cả phần FormField và react-hook-form gắn vào. */
export function PasswordInput(props: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="auth-password">
      <input {...props} type={visible ? "text" : "password"} />
      <button type="button" aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setVisible(!visible)}>
        {visible ? "Ẩn" : "Hiện"}
      </button>
    </span>
  );
}
