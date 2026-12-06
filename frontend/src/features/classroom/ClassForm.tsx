import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ApiError } from "../../lib/api-client.ts";
import "./classroom.css";

// ClassInput (API contract v1.1): tên ≤ 255, mô tả là chuỗi (có thể trống), band 0–9 bước 0.5 bắt buộc.
const classSchema = z.object({
  name: z.string().trim().min(1, "Nhập tên lớp.").max(255, "Tên lớp tối đa 255 ký tự."),
  description: z.string().trim(),
  targetBand: z.string().trim().min(1, "Nhập band mục tiêu.").refine((value) => /^\d+(\.\d+)?$/.test(value) && Number(value) >= 0 && Number(value) <= 9 && Number.isInteger(Number(value) * 2), "Band phải từ 0 đến 9, theo bước 0.5."),
});

// State của form dùng chuỗi; trang gọi API đổi band thành number trước khi gửi.
export type ClassFormValues = z.infer<typeof classSchema>;

interface ClassFormProps {
  initialValues?: ClassFormValues;
  onSave: (values: ClassFormValues) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}

export function ClassForm({ initialValues, onSave, onCancel, submitLabel = "Lưu lớp" }: ClassFormProps) {
  const id = useId();
  const [saveError, setSaveError] = useState("");
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<ClassFormValues>({
    resolver: zodResolver(classSchema),
    defaultValues: { name: "", description: "", targetBand: "" },
    values: initialValues,
  });

  const save = handleSubmit(async (values) => {
    setSaveError("");
    try {
      await onSave(values);
    } catch (error) {
      if (error instanceof ApiError) {
        for (const field of ["name", "description", "targetBand"] as const) {
          if (error.fieldErrors[field]) setError(field, { message: error.fieldErrors[field] });
        }
      }
      setSaveError(error instanceof Error ? error.message : "Không thể lưu lớp. Vui lòng thử lại.");
    }
  });

  return (
    <form className="classroom-form" onSubmit={save} noValidate aria-label="Thông tin lớp học" aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting}>
        {!onCancel && <legend>Thông tin lớp học</legend>}
        <label htmlFor={`${id}-name`}>Tên lớp</label>
        <input id={`${id}-name`} {...register("name")} maxLength={255} aria-invalid={!!errors.name} aria-describedby={errors.name ? `${id}-name-error` : undefined} required />
        {errors.name && <p className="classroom-error" id={`${id}-name-error`}>{errors.name.message}</p>}

        <label htmlFor={`${id}-description`}>Mô tả</label>
        <textarea id={`${id}-description`} {...register("description")} rows={3} aria-invalid={!!errors.description} aria-describedby={errors.description ? `${id}-description-error` : undefined} />
        {errors.description && <p className="classroom-error" id={`${id}-description-error`}>{errors.description.message}</p>}

        <label htmlFor={`${id}-band`}>Band mục tiêu</label>
        <input id={`${id}-band`} {...register("targetBand")} inputMode="decimal" aria-invalid={!!errors.targetBand} aria-describedby={errors.targetBand ? `${id}-band-error` : undefined} required />
        {errors.targetBand && <p className="classroom-error" id={`${id}-band-error`}>{errors.targetBand.message}</p>}

        {saveError && <p className="classroom-error" role="alert">{saveError}</p>}
        <div className="classroom-form-actions">
          {onCancel && <button type="button" onClick={onCancel}>Hủy</button>}
          <button className="classroom-primary" type="submit">{isSubmitting ? "Đang lưu…" : submitLabel}</button>
        </div>
      </fieldset>
    </form>
  );
}
