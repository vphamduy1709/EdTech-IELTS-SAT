import { useCallback, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ClassForm, type ClassFormValues } from "./ClassForm.tsx";
import { SessionForm } from "./SessionForm.tsx";
import { PaginationControls } from "../../components/PaginationControls.tsx";
import { UpcomingSessionsList } from "./UpcomingSessionsList.tsx";
import { useResource } from "../../lib/useResource.ts";
import { useIdempotencyKey, withKey } from "../../lib/useIdempotencyKey.ts";
import * as api from "./classroom.api.ts";
import "./classroom.css";

function classInput(values: ClassFormValues): api.ClassInput {
  return { name: values.name, description: values.description, targetBand: Number(values.targetBand) };
}

const isArchived = (cls: { archivedAt: string | null }) => cls.archivedAt !== null;

export function TeacherClassesPage() {
  const { classId } = useParams();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const createKey = useIdempotencyKey();
  const load = useCallback(() => api.listClasses({ page, pageSize: 10 }), [page]);
  const classes = useResource(load, revision);

  if (classId) return <TeacherClassDetail key={classId} classId={classId} />;

  return (
    <div className="classroom-page">
      <h1>Lớp học của tôi</h1>
      <section aria-label="Danh sách lớp" className="classroom-panel">
        <div className="classroom-toolbar">
          <button type="button" onClick={() => setRevision((n) => n + 1)} disabled={classes.loading}>Tải lại danh sách</button>
        </div>
        {classes.loading && <p role="status">Đang tải lớp…</p>}
        {classes.error && <p role="alert" className="classroom-error">{classes.error}</p>}
        {classes.data && <>
          {classes.data.data.length ? <ul className="classroom-cards">{classes.data.data.map((cls) => <li key={cls.id}>
            <Link to={`/teacher/classes/${cls.id}`}>{cls.name}</Link>
            <p>{isArchived(cls) ? "Đã lưu trữ" : "Đang hoạt động"} · Band mục tiêu: {cls.targetBand}</p>
            {"joinCode" in cls && <p>Mã tham gia: <strong>{cls.joinCode}</strong></p>}
          </li>)}</ul> : <p>Chưa có lớp nào.</p>}
          <PaginationControls label="Phân trang lớp" pagination={classes.data.pagination} onPage={setPage} disabled={classes.loading} />
        </>}
      </section>
      <section aria-labelledby="create-class-title"><h2 id="create-class-title">Tạo lớp mới</h2>
        <ClassForm onSave={async (values) => {
          const cls = await withKey(createKey, (key) => api.createClass(classInput(values), key));
          setRevision((n) => n + 1);
          navigate(`/teacher/classes/${cls.id}`);
        }} />
      </section>
    </div>
  );
}

function TeacherClassDetail({ classId }: { classId: string }) {
  const [revision, setRevision] = useState(0);
  const [rosterPage, setRosterPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const codeKey = useIdempotencyKey();
  const sessionKey = useIdempotencyKey();
  const loadClass = useCallback(() => api.getClass(classId), [classId]);
  const loadRoster = useCallback(() => api.listStudents(classId, { page: rosterPage, pageSize: 10 }), [classId, rosterPage]);
  const detail = useResource(loadClass, revision);
  const roster = useResource(loadRoster, revision);
  const cls = detail.data && api.isTeacherDetail(detail.data) ? detail.data : null;

  async function action(run: () => Promise<unknown>, success: string) {
    if (busy) return;
    setBusy(true); setMessage(""); setActionError("");
    try {
      await run();
      setMessage(success);
      setRevision((n) => n + 1);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Không thể thực hiện thao tác.");
    } finally { setBusy(false); }
  }

  return (
    <div className="classroom-page">
      <Link to="/teacher/classes">← Tất cả lớp</Link>
      {message && <p role="status">{message}</p>}
      {actionError && <p role="alert" className="classroom-error">{actionError}</p>}
      {detail.loading && <p role="status">Đang tải thông tin lớp…</p>}
      {detail.error && <p role="alert" className="classroom-error">{detail.error}</p>}
      <button type="button" disabled={detail.loading || busy} onClick={() => setRevision((n) => n + 1)}>Tải lại thông tin</button>
      {cls && <>
        <h1>{cls.name}</h1>
        <p>{isArchived(cls) ? "Đã lưu trữ" : "Đang hoạt động"} · Band mục tiêu: {cls.targetBand}</p>
        <p>Mã tham gia: <strong data-testid="join-code">{cls.joinCode}</strong></p>
        <div className="classroom-toolbar">
          <Link to={`/teacher/assignments?classId=${cls.id}`}>Bài được giao</Link>
          <button type="button" disabled={busy} onClick={async () => {
            try {
              await navigator.clipboard.writeText(cls.joinCode);
              setMessage("Đã sao chép mã lớp.");
            } catch { setActionError("Không thể sao chép tự động. Hãy chọn mã và sao chép thủ công."); }
          }}>Sao chép mã</button>
          <button type="button" disabled={busy || isArchived(cls)} onClick={() => {
            if (window.confirm("Tạo mã mới? Mã cũ sẽ không còn dùng để tham gia lớp.")) {
              void action(() => withKey(codeKey, (key) => api.regenerateJoinCode(classId, key)), "Đã tạo lại mã. Mã cũ đã hết hiệu lực.");
            }
          }}>Tạo lại mã</button>
          <button type="button" disabled={busy || isArchived(cls)} onClick={() => {
            if (window.confirm(`Lưu trữ lớp ${cls.name}? Học sinh sẽ không còn thấy lớp trong danh sách đang học.`)) void action(() => api.archiveClass(classId), "Đã lưu trữ lớp.");
          }}>Lưu trữ lớp</button>
        </div>
        {isArchived(cls) ? <p>Lớp đã lưu trữ: chỉ xem lại, không sửa thông tin hay tạo buổi học mới.</p> : <>
          <section aria-labelledby="edit-class-title"><h2 id="edit-class-title">Sửa thông tin lớp</h2>
            <ClassForm initialValues={{ name: cls.name, description: cls.description, targetBand: String(cls.targetBand) }} onSave={async (values) => {
              await api.updateClass(classId, classInput(values));
              setMessage("Đã lưu thông tin lớp."); setRevision((n) => n + 1);
            }} />
          </section>
          <section aria-labelledby="create-session-title"><h2 id="create-session-title">Lên lịch buổi học</h2>
            <SessionForm onSave={async (values) => {
              await withKey(sessionKey, (key) => api.createSession(classId, values, key));
              setMessage("Đã tạo buổi học. Học sinh trong lớp có thể xem lịch.");
              setRevision((n) => n + 1);
            }} />
          </section>
        </>}
        <UpcomingSessionsList sessions={cls.sessions} heading="Lịch buổi học của lớp" emptyText="Lớp chưa có buổi học." />
      </>}
      <section aria-labelledby="roster-title" className="classroom-panel"><h2 id="roster-title">Học sinh trong lớp</h2>
        {roster.loading && <p role="status">Đang tải học sinh…</p>}
        {roster.error && <p role="alert" className="classroom-error">{roster.error}</p>}
        {roster.data && <>
          {roster.data.data.length ? <ul className="classroom-cards">{roster.data.data.map((student) => <li key={student.studentId}>
            <strong>{student.fullName}</strong>
            <p>Tham gia: <time dateTime={student.joinedAt}>{new Date(student.joinedAt).toLocaleDateString("vi-VN")}</time></p>
            <button type="button" disabled={busy} onClick={() => {
              if (window.confirm(`Xóa ${student.fullName} khỏi lớp?`)) void action(async () => {
                await api.removeStudent(classId, student.studentId);
                if (roster.data?.data.length === 1 && rosterPage > 1) setRosterPage((n) => n - 1);
              }, "Đã xóa học sinh khỏi lớp.");
            }}>Xóa {student.fullName}</button>
          </li>)}</ul> : <p>Lớp chưa có học sinh.</p>}
          <PaginationControls label="Phân trang học sinh" pagination={roster.data.pagination} onPage={setRosterPage} disabled={busy || roster.loading} />
        </>}
      </section>
    </div>
  );
}
