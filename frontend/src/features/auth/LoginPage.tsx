import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ApiError } from "../../lib/api-client.ts";
import { FormField } from "../../components/FormField.tsx";
import { useAuth } from "./useAuth.ts";
import { login as loginApi } from "./auth.api.ts";
import { roleHome, safeNextPath } from "./roleHome.ts";
import { type LoginFormValues, loginFormSchema } from "./validation.ts";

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
    <main style={{ maxWidth: 480, margin: "64px auto", padding: "0 24px" }}>
      <h1>Đăng nhập</h1>
      {reauth && <p role="status">Đăng nhập lại đúng tài khoản để tiếp tục. Bài làm đang lưu trên máy này vẫn được giữ.</p>}

      {formError && (
        <p role="alert" style={{ color: "#b91c1c" }}>
          {formError}
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField id="email" label="Email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" {...register("email")} />
        </FormField>

        <FormField id="password" label="Mật khẩu" error={errors.password?.message}>
          <input id="password" type="password" autoComplete="current-password" {...register("password")} />
        </FormField>

        <button type="submit" disabled={isSubmitting}>
          Đăng nhập
        </button>
      </form>

      <p>
        Chưa có tài khoản? <Link to="/register">Đăng ký</Link>
      </p>
    </main>
  );
}
