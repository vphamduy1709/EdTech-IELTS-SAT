import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ApiError } from "../../lib/api-client.ts";
import "./classroom.css";

const sessionSchema = z.object({
  title: z.string().trim().max(200, "Tên buổi học tối đa 200 ký tự."),
  startsAt: z.string().min(1, "Chọn giờ bắt đầu.").refine((value) => Number.isFinite(new Date(value).getTime()), "Giờ bắt đầu không hợp lệ."),
  endsAt: z.string().min(1, "Chọn giờ kết thúc.").refine((value) => Number.isFinite(new Date(value).getTime()), "Giờ kết thúc không hợp lệ."),
  meetingUrl: z.string().trim().max(2048, "Link phòng học tối đa 2.048 ký tự.").refine((value) => {
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Nhập link phòng học bắt đầu bằng http:// hoặc https://."),
}).refine((value) => new Date(value.endsAt).getTime() > new Date(value.startsAt).getTime(), {
  path: ["endsAt"], message: "Giờ kết thúc phải sau giờ bắt đầu.",
});

export type SessionFormValues = z.infer<typeof sessionSchema>;

interface SessionFormProps {
  onSave: (values: SessionFormValues) => Promise<void>;
}

export function SessionForm({ onSave }: SessionFormProps) {
  const id = useId();
  const [saveError, setSaveError] = useState("");
  const { register, reset, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<SessionFormValues>({
    resolver: zodResolver(sessionSchema),
    defaultValues: { title: "", startsAt: "", endsAt: "", meetingUrl: "" },
  });

  const save = handleSubmit(async (values) => {
    setSaveError("");
    try {
      await onSave({ ...values, startsAt: new Date(values.startsAt).toISOString(), endsAt: new Date(values.endsAt).toISOString() });
      reset();
    } catch (error) {
      if (error instanceof ApiError) {
        for (const field of ["title", "startsAt", "endsAt", "meetingUrl"] as const) {
          if (error.fieldErrors[field]) setError(field, { message: error.fieldErrors[field] });
        }
      }
      setSaveError(error instanceof Error ? error.message : "Không thể tạo buổi học. Vui lòng thử lại.");
    }
  });

  return (
    <form className="classroom-form" onSubmit={save} noValidate aria-label="Tạo buổi học">
      <fieldset disabled={isSubmitting}>
        <legend>Tạo buổi học</legend>
        <label htmlFor={`${id}-title`}>Tên buổi học</label>
        <input id={`${id}-title`} {...register("title")} maxLength={200} aria-invalid={!!errors.title} aria-describedby={errors.title ? `${id}-title-error` : undefined} />
        {errors.title && <p className="classroom-error" id={`${id}-title-error`}>{errors.title.message}</p>}

        <p className="classroom-hint">Chọn giờ theo múi giờ trên thiết bị của bạn.</p>
        <label htmlFor={`${id}-start`}>Bắt đầu</label>
        <input id={`${id}-start`} type="datetime-local" {...register("startsAt")} aria-invalid={!!errors.startsAt} aria-describedby={errors.startsAt ? `${id}-start-error` : undefined} required />
        {errors.startsAt && <p className="classroom-error" id={`${id}-start-error`}>{errors.startsAt.message}</p>}

        <label htmlFor={`${id}-end`}>Kết thúc</label>
        <input id={`${id}-end`} type="datetime-local" {...register("endsAt")} aria-invalid={!!errors.endsAt} aria-describedby={errors.endsAt ? `${id}-end-error` : undefined} required />
        {errors.endsAt && <p className="classroom-error" id={`${id}-end-error`}>{errors.endsAt.message}</p>}

        <label htmlFor={`${id}-url`}>Link phòng học</label>
        <input id={`${id}-url`} type="url" {...register("meetingUrl")} maxLength={2048} aria-invalid={!!errors.meetingUrl} aria-describedby={errors.meetingUrl ? `${id}-url-error` : undefined} required />
        {errors.meetingUrl && <p className="classroom-error" id={`${id}-url-error`}>{errors.meetingUrl.message}</p>}

        {saveError && <p className="classroom-error" role="alert">{saveError}</p>}
        <button type="submit">{isSubmitting ? "Đang tạo…" : "Tạo buổi học"}</button>
      </fieldset>
    </form>
  );
}
