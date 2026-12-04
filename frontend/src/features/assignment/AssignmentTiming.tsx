import type { TeacherAssignment } from "./assignment.api.ts";

const dateAndTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });

export function AssignmentTime({ value }: { value: string }) {
  return <time dateTime={value}>{dateAndTime.format(new Date(value))}</time>;
}

export function AssignmentTiming({ assignment }: { assignment: TeacherAssignment }) {
  return (
    <dl className="assignment-timing">
      <div><dt>Mở bài</dt><dd><AssignmentTime value={assignment.opensAt} /></dd></div>
      <div><dt>Hạn nộp</dt><dd><AssignmentTime value={assignment.deadline} /></dd></div>
      <div><dt>Thời lượng</dt><dd>{assignment.durationMinutes} phút</dd></div>
    </dl>
  );
}
