import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { FormField } from "../../components/FormField.tsx";
import { ApiError } from "../../lib/api-client.ts";
import type { TeacherClass } from "../classroom/classroom.api.ts";
import { useIdempotencyKey } from "../classroom/useIdempotencyKey.ts";
import { useResource } from "../classroom/useResource.ts";
import { createAssignment, listPublishedExams, type AssignmentInput, type TeacherAssignment } from "./assignment.api.ts";
import { assignmentFormSchema, type AssignmentFormValues } from "./assignment.form.ts";
import { skillLabels } from "./assignment.labels.ts";

interface Props {
  classes: TeacherClass[];
  classId: string;
  open: boolean;
  onDismiss: (retainRequest: boolean) => void;
  onAssigned: (assignment: TeacherAssignment) => void;
}

const fields = ["classId", "examId", "opensAt", "deadline", "durationMinutes"] as const;

export function AssignExamModal({ classes, classId, open, onDismiss, onAssigned }: Props) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const sending = useRef(false);
  const keys = useIdempotencyKey();
  const [pendingInput, setPendingInput] = useState<AssignmentInput | null>(null);
  const [requestInFlight, setRequestInFlight] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [loadRevision, setLoadRevision] = useState(0);
  const exams = useResource(listPublishedExams, loadRevision);
  const activeClasses = classes.filter((cls) => cls.archivedAt === null);
  const defaultClass = activeClasses.find((cls) => cls.id === classId);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<AssignmentFormValues, unknown, AssignmentInput>({
      resolver: zodResolver(assignmentFormSchema),
      defaultValues: { classId: defaultClass?.id ?? "", examId: "", opensAt: "", deadline: "", durationMinutes: "" },
    });

  useEffect(() => {
    const element = dialog.current;
    if (!open) return;
    element?.showModal();
    return () => element?.close();
  }, [open]);

  async function submit(input: AssignmentInput) {
    if (sending.current) return;
    sending.current = true;
    setRequestInFlight(true);
    setRequestError("");
    try {
      const assignment = await createAssignment(input, keys.current());
      keys.settle();
      onAssigned(assignment);
    } catch (error) {
      const confirmed = error instanceof ApiError && (error.status < 500 || error.code === "READING_CONFIG_UNAVAILABLE");
      if (confirmed) {
        keys.settle(error);
        setPendingInput(null);
        for (const field of fields) {
          const message = error.fieldErrors[field];
          if (message) setError(field, { type: "server", message });
        }
        setRequestError(error.message);
      } else {
        setPendingInput(input);
        setRequestError("Chưa nhận được kết quả giao bài. Hãy thử lại với cùng thông tin.");
      }
    } finally {
      sending.current = false;
      setRequestInFlight(false);
    }
  }

  return (
    <dialog ref={dialog} className="assignment-dialog" aria-labelledby={`${id}-title`} onCancel={(event) => {
      event.preventDefault();
      if (!sending.current) onDismiss(pendingInput !== null);
    }}>
      <h2 id={`${id}-title`}>Giao bài</h2>
      {exams.loading && <p role="status">Đang tải đề đã xuất bản…</p>}
      {exams.error && <div>
        <p role="alert">{exams.error}</p>
        <button type="button" onClick={() => setLoadRevision((value) => value + 1)}>Tải lại danh sách đề</button>
      </div>}
      {exams.data?.length === 0 && <p>Chưa có đề đã xuất bản. Hãy xuất bản đề trong ngân hàng đề trước khi giao.</p>}
      <form noValidate onSubmit={(event) => {
        if (pendingInput) {
          event.preventDefault();
          void submit(pendingInput);
          return;
        }
        void handleSubmit(submit)(event);
      }}>
        <fieldset className="assignment-fields" disabled={isSubmitting || pendingInput !== null}>
          <FormField id={`${id}-class`} label="Lớp học" error={errors.classId?.message}>
            <select id={`${id}-class`} {...register("classId")}>
              <option value="">Chọn lớp</option>
              {activeClasses.map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
            </select>
          </FormField>
          <FormField id={`${id}-exam`} label="Đề đã xuất bản" error={errors.examId?.message}>
            <select id={`${id}-exam`} disabled={!exams.data?.length} {...register("examId")}>
              <option value="">Chọn đề</option>
              {exams.data?.map((exam) => (
                <option key={exam.examId} value={exam.examId}>{exam.title} · {skillLabels[exam.skill]}</option>
              ))}
            </select>
          </FormField>
          <div className="assignment-dates">
            <FormField id={`${id}-opens`} label="Thời điểm mở" error={errors.opensAt?.message}>
              <input id={`${id}-opens`} type="datetime-local" {...register("opensAt")} />
            </FormField>
            <FormField id={`${id}-deadline`} label="Hạn nộp" error={errors.deadline?.message}>
              <input id={`${id}-deadline`} type="datetime-local" {...register("deadline")} />
            </FormField>
          </div>
          <FormField id={`${id}-duration`} label="Thời lượng (phút)" error={errors.durationMinutes?.message}>
            <input id={`${id}-duration`} type="number" min="1" step="1" {...register("durationMinutes")} />
          </FormField>
        </fieldset>
        {requestError && <p role="alert" className="assignment-error">{requestError}</p>}
        <div className="assignment-actions">
          <button type="button" onClick={() => onDismiss(pendingInput !== null)} disabled={isSubmitting || requestInFlight}>Đóng</button>
          <button className="assignment-primary" type="submit" disabled={isSubmitting || requestInFlight || !exams.data?.length}>
            {requestInFlight ? "Đang gửi…" : pendingInput ? "Thử lại" : "Giao bài"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
