import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ApiError } from "../../lib/api-client.ts";
import { FormField } from "../../components/FormField.tsx";
import { PasswordInput } from "./PasswordInput.tsx";
import { useAuth } from "./useAuth.ts";
import { login as loginApi } from "./auth.api.ts";
import { roleHome, safeNextPath } from "./roleHome.ts";
import { type LoginFormValues, loginFormSchema } from "./validation.ts";

// AC: AC1-US-AUTH-02, AC2-US-AUTH-02, AC4-US-AUTH-04
export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, setSession, signOut } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  // `?reauth=1`: kết thúc phiên hiện tại rồi đăng nhập lại (phòng thi khi hết phiên / phiên không đủ thời lượng, T-028).
  const reauth = params.get("reauth") === "1";
  const [endingSession, setEndingSession] = useState(() => reauth && user !== null);
  const started = useRef(false);
  useEffect(() => {
    if (!endingSession || started.current) return;
    started.current = true;
    void signOut().finally(() => setEndingSession(false));
  }, [endingSession, signOut]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
  });

  if (user && !endingSession) return <Navigate to={safeNextPath(params.get("next"), roleHome(user.role))} replace />;

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);
    try {
      const signedIn = await loginApi(values.email, values.password);
      setSession(signedIn);
      navigate(safeNextPath(params.get("next"), roleHome(signedIn.role)), { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        // BR-AUTH-06: thông báo chung, không nói rõ sai email hay sai mật khẩu.
        setFormError("Email hoặc mật khẩu không đúng.");
        return;
      }
      setFormError("Không thể đăng nhập lúc này. Vui lòng thử lại.");
    }
  };

  return (
    <>
      <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        {reauth && <p className="auth-note" role="status">Đăng nhập lại đúng tài khoản để tiếp tục. Bài làm đang lưu trên máy này vẫn được giữ.</p>}
        {formError && <p className="auth-alert" role="alert">{formError}</p>}

        <FormField className="auth-field" id="email" label="Email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" placeholder="ten@email.com" {...register("email")} />
        </FormField>

        <FormField className="auth-field" id="password" label="Mật khẩu" error={errors.password?.message}>
          <PasswordInput id="password" autoComplete="current-password" {...register("password")} />
        </FormField>

        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          Đăng nhập
        </button>
      </form>
      <p className="auth-foot">Học sinh và giáo viên dùng chung một ô đăng nhập.</p>
    </>
  );
}
