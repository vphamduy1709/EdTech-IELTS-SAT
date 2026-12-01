import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ApiError } from "../../lib/api-client.ts";
import { useAuth } from "./useAuth.ts";
import { register as registerApi } from "./auth.api.ts";
import { roleHome } from "./roleHome.ts";
import { type RegisterFormValues, registerFormSchema } from "./validation.ts";
import { FormField } from "../../components/FormField.tsx";

export function RegisterPage() {
  const navigate = useNavigate();
  const { user, setSession } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { fullName: "", email: "", password: "", role: "STUDENT" },
  });

  if (user) return <Navigate to={roleHome(user.role)} replace />;

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null);
    try {
      const created = await registerApi(values);
      setSession(created);
      navigate(roleHome(created.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiError && (err.status === 409 || err.status === 422)) {
        const fieldNames = Object.keys(err.fieldErrors);
        for (const field of fieldNames) {
          if (field === "fullName" || field === "email" || field === "password" || field === "role") {
            setError(field, { type: "server", message: err.fieldErrors[field] });
          }
        }
        // BR-AUTH-03: giữ các ô đã nhập, chỉ xóa mật khẩu.
        setValue("password", "");
        if (fieldNames.length === 0) setFormError(err.message);
        return;
      }
      setFormError("Không thể đăng ký lúc này. Vui lòng thử lại.");
    }
  };

  return (
    <main style={{ maxWidth: 480, margin: "64px auto", padding: "0 24px" }}>
      <h1>Đăng ký</h1>

      {formError && (
        <p role="alert" style={{ color: "#b91c1c" }}>
          {formError}
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField id="fullName" label="Họ và tên" error={errors.fullName?.message}>
          <input id="fullName" type="text" autoComplete="name" {...register("fullName")} />
        </FormField>

        <FormField id="email" label="Email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" {...register("email")} />
        </FormField>

        <FormField id="password" label="Mật khẩu" error={errors.password?.message} hint="Tối thiểu 8 ký tự.">
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            {...register("password")}
          />
        </FormField>

        <fieldset style={{ border: 0, padding: 0, marginBottom: 16 }}>
          <legend>Vai trò</legend>
          <label style={{ marginRight: 16 }}>
            <input type="radio" value="TEACHER" {...register("role")} /> Giáo viên
          </label>
          <label>
            <input type="radio" value="STUDENT" {...register("role")} /> Học sinh
          </label>
          {errors.role && (
            <p id="role-error" role="alert" style={{ color: "#b91c1c", margin: "4px 0 0" }}>
              {errors.role.message}
            </p>
          )}
        </fieldset>

        <button type="submit" disabled={isSubmitting}>
          Đăng ký
        </button>
      </form>

      <p>
        Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
      </p>
    </main>
  );
}
