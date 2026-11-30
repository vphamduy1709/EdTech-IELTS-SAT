import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ApiError } from "../../lib/api-client.ts";
import { FormField } from "../../components/FormField.tsx";
import { useAuth } from "./useAuth.ts";
import { login as loginApi } from "./auth.api.ts";
import { roleHome } from "./roleHome.ts";
import { type LoginFormValues, loginFormSchema } from "./validation.ts";

export function LoginPage() {
  const navigate = useNavigate();
  const { user, setSession } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
  });

  if (user) return <Navigate to={roleHome(user.role)} replace />;

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);
    try {
      const signedIn = await loginApi(values.email, values.password);
      setSession(signedIn);
      navigate(roleHome(signedIn.role), { replace: true });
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
