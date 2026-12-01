import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { ClassForm } from "../src/features/classroom/ClassForm.tsx";
import type { ClassFormValues } from "../src/features/classroom/ClassForm.tsx";
import { SessionForm } from "../src/features/classroom/SessionForm.tsx";
import { UpcomingSessionsList } from "../src/features/classroom/UpcomingSessionsList.tsx";
import type { UpcomingSession } from "../src/features/classroom/UpcomingSessionsList.tsx";
import "../src/index.css";

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
tomorrow.setHours(18, 0, 0, 0);

function ClassroomPreview() {
  const [classValues, setClassValues] = useState<ClassFormValues>({
    name: "IELTS Reading A",
    description: "Luyện Reading và Writing Task 2.",
    targetBand: "6.5",
  });
  const [message, setMessage] = useState("");
  const [sessions, setSessions] = useState<UpcomingSession[]>([{
    id: "sample-session",
    className: "IELTS Reading A",
    title: "Reading practice",
    startsAt: tomorrow.toISOString(),
    endsAt: new Date(tomorrow.getTime() + 60 * 60 * 1000).toISOString(),
    meetingUrl: "https://meet.google.com/",
  }]);

  return (
    <main className="classroom-preview">
      <header className="classroom-preview-header">
        <h1>Xem thử giao diện lớp học</h1>
        <p>Dữ liệu mẫu. Thay đổi chỉ được giữ trong tab này và sẽ mất khi tải lại trang.</p>
        <p role="status">{message}</p>
      </header>
      <div className="classroom-preview-grid">
        <ClassForm initialValues={classValues} onSave={async (values) => {
          setClassValues(values);
          setSessions((current) => current.map((session) => ({ ...session, className: values.name })));
          setMessage(`Đã lưu thử lớp ${values.name}.`);
        }} />
        <SessionForm onSave={async (values) => {
          setSessions((current) => [...current, { ...values, id: crypto.randomUUID(), className: classValues.name }]);
          setMessage(`Đã thêm buổi ${values.title} vào lịch mẫu.`);
        }} />
        <UpcomingSessionsList sessions={sessions} />
      </div>
    </main>
  );
}

if (import.meta.env.DEV) {
  createRoot(document.getElementById("root")!).render(<StrictMode><ClassroomPreview /></StrictMode>);
}
