import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ApiError } from "../../lib/api-client.ts";
import { PasswordInput } from "./PasswordInput.tsx";
import { useAuth } from "./useAuth.ts";
import { register as registerApi } from "./auth.api.ts";
import { roleHome } from "./roleHome.ts";
import { type RegisterFormValues, registerFormSchema } from "./validation.ts";
import { FormField } from "../../components/FormField.tsx";

// AC: AC1-US-AUTH-01, AC2-US-AUTH-01, AC3-US-AUTH-04
export function RegisterPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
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
    defaultValues: { fullName: "", email: "", password: "", role: params.get("role") === "TEACHER" ? "TEACHER" : "STUDENT" },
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
    <>
      <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        {formError && <p className="auth-alert" role="alert">{formError}</p>}

        <FormField className="auth-field" id="fullName" label="Họ và tên" error={errors.fullName?.message}>
          <input id="fullName" type="text" autoComplete="name" {...register("fullName")} />
        </FormField>

        <FormField className="auth-field" id="email" label="Email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" placeholder="ten@email.com" {...register("email")} />
        </FormField>

        <FormField className="auth-field" id="password" label="Mật khẩu" error={errors.password?.message}>
          <PasswordInput id="password" autoComplete="new-password" placeholder="Ít nhất 8 ký tự" {...register("password")} />
        </FormField>

        <fieldset className="auth-roles">
          <legend>Bạn là</legend>
          <div>
            <label>
              <input type="radio" value="STUDENT" aria-label="Học sinh" {...register("role")} />
              Học sinh<small>Vào lớp, làm bài</small>
            </label>
            <label>
              <input type="radio" value="TEACHER" aria-label="Giáo viên" {...register("role")} />
              Giáo viên<small>Soạn đề, chấm bài</small>
            </label>
          </div>
          {errors.role && <p id="role-error" role="alert">{errors.role.message}</p>}
        </fieldset>

        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          Tạo tài khoản
        </button>
      </form>
      <p className="auth-foot">Học sinh có mã lớp thì tạo tài khoản trước, rồi nhập mã sau khi vào.</p>
    </>
  );
}
