import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useCallback, useId, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { FormField } from "../../components/FormField.tsx";
import { ApiError } from "../../lib/api-client.ts";
import { listStudents, type TeacherClass } from "../classroom/classroom.api.ts";
import { getExam } from "../exam/exam.api.ts";
import { useIdempotencyKey } from "../../lib/useIdempotencyKey.ts";
import { useResource } from "../../lib/useResource.ts";
import { createAssignment, listPublishedExams, type AssignmentInput, type TeacherAssignment } from "./assignment.api.ts";
import { assignmentFormSchema, type AssignmentFormValues } from "./assignment.form.ts";
import { skillLabels } from "./assignment.labels.ts";
import { AssignmentTime } from "./AssignmentTiming.tsx";

interface Props {
  classes: TeacherClass[];
  classId: string;
  onUncertain: () => void;
  onDismiss: (retainRequest: boolean) => void;
  onAssigned: (assignment: TeacherAssignment) => void;
}

const fields = ["classId", "examId", "opensAt", "deadline", "durationMinutes"] as const;
const dateFields = [
  { name: "opensAt", legend: "Thời điểm mở", date: "Ngày mở", time: "Giờ mở" },
  { name: "deadline", legend: "Hạn nộp", date: "Ngày hết hạn", time: "Giờ hết hạn" },
] as const;

// AC: AC1-US-ASG-01, AC2-US-ASG-01
export function AssignExamForm({ classes, classId, onUncertain, onDismiss, onAssigned }: Props) {
  const id = useId();
  const sending = useRef(false);
  const keys = useIdempotencyKey();
  const [pendingInput, setPendingInput] = useState<AssignmentInput | null>(null);
  const [requestInFlight, setRequestInFlight] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [loadRevision, setLoadRevision] = useState(0);
  const exams = useResource(listPublishedExams, loadRevision);
  const activeClasses = classes.filter((cls) => cls.archivedAt === null);
  const defaultClass = activeClasses.find((cls) => cls.id === classId);
  const { register, handleSubmit, setError, control, formState: { errors, isSubmitting } } =
    useForm<AssignmentFormValues, unknown, AssignmentInput>({
      resolver: zodResolver(assignmentFormSchema),
      defaultValues: { classId: defaultClass?.id ?? "", examId: "", opensAt: "", deadline: "", durationMinutes: "" },
    });

  const values = useWatch({ control });
  const selectedClass = activeClasses.find((item) => item.id === values.classId);
  const selectedExam = exams.data?.find((item) => item.examId === values.examId);
  const loadRoster = useCallback(async () => selectedClass ? {
    id: selectedClass.id, count: (await listStudents(selectedClass.id, { page: 1, pageSize: 1 })).pagination.total,
  } : null, [selectedClass]);
  const loadExam = useCallback(() => selectedExam ? getExam(selectedExam.examId) : Promise.resolve(null), [selectedExam]);
  const roster = useResource(loadRoster).data;
  const exam = useResource(loadExam).data;
  const questionCount = exam && exam.examId === selectedExam?.examId
    ? (exam.skill === "WRITING" ? 1 : exam.passages.reduce((count, passage) =>
      count + passage.groups.reduce((total, group) => total + group.questions.length, 0), 0))
    : null;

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
        onUncertain();
        setRequestError("Chưa nhận được kết quả giao bài. Hãy thử lại với cùng thông tin.");
      }
    } finally {
      sending.current = false;
      setRequestInFlight(false);
    }
  }

  return (
    <div className="assignment-compose">
      <form className="assignment-panel assignment-form" aria-label="Thông tin giao bài" noValidate onSubmit={(event) => {
        if (pendingInput) {
          event.preventDefault();
          void submit(pendingInput);
          return;
        }
        void handleSubmit(submit)(event);
      }}>
        {exams.loading && <p role="status">Đang tải đề đã xuất bản…</p>}
        {exams.error && <div>
          <p role="alert">{exams.error}</p>
          <button type="button" onClick={() => setLoadRevision((value) => value + 1)}>Tải lại danh sách đề</button>
        </div>}
        {exams.data?.length === 0 && <p>Chưa có đề đã xuất bản. Hãy xuất bản đề trong ngân hàng đề trước khi giao.</p>}
        <fieldset className="assignment-fields" disabled={isSubmitting || pendingInput !== null}>
          <FormField id={`${id}-exam`} label="Đề đã xuất bản" error={errors.examId?.message}>
            <select id={`${id}-exam`} disabled={!exams.data?.length} {...register("examId")}>
              <option value="">Chọn đề</option>
              {exams.data?.map((exam) => (
                <option key={exam.examId} value={exam.examId}>{exam.title} · {skillLabels[exam.skill]}</option>
              ))}
            </select>
          </FormField>
          <FormField id={`${id}-class`} label="Lớp học" error={errors.classId?.message}>
            <select id={`${id}-class`} {...register("classId")}>
              <option value="">Chọn lớp</option>
              {activeClasses.map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
            </select>
          </FormField>
          <div className="assignment-dates">
            {dateFields.map((dateField) => <Controller key={dateField.name} name={dateField.name} control={control}
              render={({ field, fieldState }) => {
                const [day, time = ""] = field.value.split("T");
                const errorId = fieldState.error ? `${id}-${dateField.name}-error` : undefined;
                return <fieldset className="assignment-date-field">
                  <legend>{dateField.legend}</legend>
                  <div>
                    <input type="date" ref={field.ref} aria-label={dateField.date} value={day}
                      aria-invalid={Boolean(errorId)} aria-describedby={errorId} onBlur={field.onBlur}
                      onChange={(event) => field.onChange(`${event.target.value}T${time}`)} />
                    <input type="time" aria-label={dateField.time} value={time}
                      aria-invalid={Boolean(errorId)} aria-describedby={errorId} onBlur={field.onBlur}
                      onChange={(event) => field.onChange(`${day}T${event.target.value}`)} />
                  </div>
                  {fieldState.error && <p className="assignment-error" id={errorId} role="alert">{fieldState.error.message}</p>}
                </fieldset>;
              }} />)}
          </div>
          <FormField id={`${id}-duration`} label="Thời lượng (phút)" error={errors.durationMinutes?.message}
            hint="Bài đóng ở mốc sớm hơn giữa hết thời lượng làm bài và hạn nộp.">
            <input id={`${id}-duration`} type="number" min="1" step="1" {...register("durationMinutes")} />
          </FormField>
        </fieldset>
        {requestError && <p role="alert" className="assignment-error">{requestError}</p>}
        <div className="assignment-actions">
          <button type="button" onClick={() => onDismiss(pendingInput !== null)} disabled={isSubmitting || requestInFlight}>
            {pendingInput ? "Đóng" : "Hủy"}
          </button>
          <button className="assignment-primary" type="submit" disabled={isSubmitting || requestInFlight || !exams.data?.length}>
            <Send aria-hidden="true" size={16} />
            {requestInFlight ? "Đang gửi…" : pendingInput ? "Thử lại" : "Giao bài"}
          </button>
        </div>
      </form>
      <aside className="assignment-panel assignment-summary" aria-labelledby={`${id}-summary`}>
        <h2 id={`${id}-summary`}>Tóm tắt</h2>
        <dl>
          <div><dt>Học sinh nhận bài</dt><dd>{roster && roster.id === selectedClass?.id ? roster.count : "—"}</dd></div>
          <div><dt>Số câu</dt><dd>{questionCount ?? "—"}</dd></div>
          <div><dt>Mở</dt><dd>{values.opensAt && Number.isFinite(Date.parse(values.opensAt)) ? <AssignmentTime value={values.opensAt} /> : "—"}</dd></div>
          <div><dt>Hạn nộp</dt><dd>{values.deadline && Number.isFinite(Date.parse(values.deadline)) ? <AssignmentTime value={values.deadline} /> : "—"}</dd></div>
        </dl>
        <p>Học sinh vào lớp sau khi giao vẫn thấy bài và có thể làm nếu bài đang mở.</p>
      </aside>
    </div>
  );
}
