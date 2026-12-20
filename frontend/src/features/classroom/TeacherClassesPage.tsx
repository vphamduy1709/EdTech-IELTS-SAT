import { Plus, Send, Users, Video } from "lucide-react";
import { useCallback, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ClassForm, type ClassFormValues } from "./ClassForm.tsx";
import { ClassroomDialog } from "./ClassroomDialog.tsx";
import { SessionForm } from "./SessionForm.tsx";
import { PaginationControls } from "../../components/PaginationControls.tsx";
import { UpcomingSessionsList } from "./UpcomingSessionsList.tsx";
import { useResource } from "../../lib/useResource.ts";
import { useIdempotencyKey, withKey } from "../../lib/useIdempotencyKey.ts";
import { TeacherAssignmentList } from "../assignment/TeacherAssignmentsPage.tsx";
import { ClassDashboard } from "../dashboard/ClassDashboard.tsx";
import * as api from "./classroom.api.ts";
import "./classroom.css";

function classInput(values: ClassFormValues): api.ClassInput {
  return { name: values.name, description: values.description, targetBand: Number(values.targetBand) };
}

const isArchived = (cls: { archivedAt: string | null }) => cls.archivedAt !== null;
const classTabs = [
  ["students", "Học sinh"], ["sessions", "Buổi học"], ["assignments", "Bài đã giao"], ["dashboard", "Thống kê"],
] as const;

export function TeacherClassesPage() {
  const { classId } = useParams();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "active" | "archived">("all");
  const createKey = useIdempotencyKey();
  const load = useCallback(() => api.listClasses({ page, pageSize: 10 }), [page]);
  const classes = useResource(load, revision);

  if (classId) return <TeacherClassDetail key={classId} classId={classId} />;

  const rows = classes.data?.data.filter((cls) => filter === "all" || isArchived(cls) === (filter === "archived"));

  return (
    <div className="classroom-page">
      <header className="classroom-heading">
        <div><h1>Lớp học</h1>{classes.data && <p className="classroom-hint">{classes.data.pagination.total} lớp</p>}</div>
        <button type="button" className="classroom-primary" onClick={() => setCreateOpen(true)}><Plus size={16} aria-hidden="true" />Tạo lớp</button>
      </header>
      <section aria-label="Danh sách lớp">
        <div className="classroom-toolbar">
          <div className="classroom-segmented" role="group" aria-label={classes.data && classes.data.pagination.total > 10 ? "Lọc lớp trên trang này" : "Lọc lớp"}>
            {([["all", "Tất cả"], ["active", "Đang dạy"], ["archived", "Đã lưu trữ"]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
            ))}
          </div>
          <button type="button" onClick={() => setRevision((n) => n + 1)} disabled={classes.loading}>Tải lại danh sách</button>
        </div>
        {classes.loading && <p role="status">Đang tải lớp…</p>}
        {classes.error && <p role="alert" className="classroom-error">{classes.error}</p>}
        {classes.data && <>
          {rows?.length ? <ul className="classroom-cards">{rows.map((cls) => <li key={cls.id} className="classroom-panel">
            <Link className="classroom-class-card" to={`/teacher/classes/${cls.id}`} aria-label={cls.name}>
              <div className="classroom-heading"><span className="classroom-icon"><Users size={18} aria-hidden="true" /></span><span className="classroom-badge">Band {cls.targetBand}</span></div>
              <div><h2>{cls.name}</h2>{cls.description && <p className="classroom-hint">{cls.description}</p>}</div>
              <div className="classroom-card-foot"><span>{isArchived(cls) ? "Đã lưu trữ" : "Đang hoạt động"}</span>
                {"joinCode" in cls && <code className="classroom-code">{String(cls.joinCode)}</code>}</div>
            </Link>
          </li>)}</ul> : <div className="classroom-panel classroom-empty">
            {classes.data.data.length ? "Không có lớp phù hợp trên trang này." : "Chưa có lớp nào."}
          </div>}
          <PaginationControls label="Phân trang lớp" pagination={classes.data.pagination} onPage={setPage} disabled={classes.loading} />
        </>}
      </section>
      {createOpen && <ClassroomDialog title="Tạo lớp mới" onDismiss={() => setCreateOpen(false)}>
        <ClassForm submitLabel="Tạo lớp" onCancel={() => setCreateOpen(false)} onSave={async (values) => {
          const cls = await withKey(createKey, (key) => api.createClass(classInput(values), key));
          setCreateOpen(false);
          setRevision((n) => n + 1);
          navigate(`/teacher/classes/${cls.id}`);
        }} />
      </ClassroomDialog>}
    </div>
  );
}

function TeacherClassDetail({ classId }: { classId: string }) {
  const [revision, setRevision] = useState(0);
  const [rosterPage, setRosterPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [tab, setTab] = useState<(typeof classTabs)[number][0]>("students");
  const dashboardEnabled = import.meta.env.VITE_FEATURE_CLASS_DASHBOARD === "true";
  const [form, setForm] = useState<"edit" | "session" | null>(null);
  const codeKey = useIdempotencyKey();
  const sessionKey = useIdempotencyKey();
  const loadClass = useCallback(() => api.getClass(classId), [classId]);
  const loadRoster = useCallback(() => api.listStudents(classId, { page: rosterPage, pageSize: 10 }), [classId, rosterPage]);
  const detail = useResource(loadClass, revision);
  const roster = useResource(loadRoster, revision);
  const cls = detail.data && api.isTeacherDetail(detail.data) ? detail.data : null;
  const nextSession = cls?.sessions.filter((session) => Date.parse(session.endsAt) >= Date.now())
    .sort((left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt))[0];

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
      <Link className="classroom-crumb" to="/teacher/classes">← Tất cả lớp</Link>
      {message && <p role="status" className="classroom-success">{message}</p>}
      {actionError && <p role="alert" className="classroom-error">{actionError}</p>}
      {detail.loading && <p role="status">Đang tải thông tin lớp…</p>}
      {detail.error && <div className="classroom-panel"><p role="alert" className="classroom-error">{detail.error}</p>
        <button type="button" onClick={() => setRevision((n) => n + 1)}>Tải lại thông tin</button></div>}
      {cls && <>
        <header className="classroom-heading">
          <div><h1>{cls.name}</h1><p className="classroom-hint">{cls.description && `${cls.description} · `}Band mục tiêu {cls.targetBand}</p></div>
          <div className="classroom-actions">
            {!isArchived(cls) && <>
              <Link className="classroom-button classroom-primary" to={`/teacher/assignments?action=assign&classId=${encodeURIComponent(cls.id)}`}><Send size={16} aria-hidden="true" />Giao bài</Link>
              <button type="button" onClick={() => setForm("edit")}>Sửa lớp</button>
            </>}
            <details className="classroom-more"><summary>Thêm thao tác</summary><div>
              <button type="button" disabled={detail.loading || busy} onClick={() => setRevision((n) => n + 1)}>Tải lại thông tin</button>
              <button type="button" disabled={busy || isArchived(cls)} onClick={() => {
                if (window.confirm(`Lưu trữ lớp ${cls.name}? Học sinh sẽ không còn thấy lớp trong danh sách đang học.`)) void action(() => api.archiveClass(classId), "Đã lưu trữ lớp.");
              }}>Lưu trữ lớp</button>
            </div></details>
          </div>
        </header>
        <div className="classroom-metrics">
          <div className="classroom-panel classroom-code-card"><p className="classroom-hint">Mã tham gia</p>
            <strong className="classroom-code" data-testid="join-code">{cls.joinCode}</strong>
            <div className="classroom-actions">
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
            </div></div>
          <div className="classroom-panel classroom-stat"><div><p className="classroom-hint">Học sinh</p><strong>{roster.data?.pagination.total ?? "—"}</strong></div><span className="classroom-icon"><Users size={18} aria-hidden="true" /></span></div>
          <div className="classroom-panel classroom-stat"><div><p className="classroom-hint">Buổi tới</p>{nextSession ? <time dateTime={nextSession.startsAt}>{new Date(nextSession.startsAt).toLocaleString("vi-VN")}</time> : "Chưa có buổi học"}</div><span className="classroom-icon"><Video size={18} aria-hidden="true" /></span></div>
        </div>
        {isArchived(cls) && <p>Lớp đã lưu trữ: chỉ xem lại, không sửa thông tin hay tạo buổi học mới.</p>}
        {form === "edit" && !isArchived(cls) && <ClassroomDialog title="Sửa thông tin lớp" onDismiss={() => setForm(null)}>
            <ClassForm onCancel={() => setForm(null)} initialValues={{ name: cls.name, description: cls.description, targetBand: String(cls.targetBand) }} onSave={async (values) => {
              await api.updateClass(classId, classInput(values));
              setForm(null);
              setMessage("Đã lưu thông tin lớp."); setRevision((n) => n + 1);
            }} />
          </ClassroomDialog>}
        {form === "session" && !isArchived(cls) && <ClassroomDialog title="Thêm buổi học" onDismiss={() => setForm(null)}>
            <SessionForm onCancel={() => setForm(null)} onSave={async (values) => {
              await withKey(sessionKey, (key) => api.createSession(classId, values, key));
              setForm(null);
              setMessage("Đã tạo buổi học. Học sinh trong lớp có thể xem lịch.");
              setRevision((n) => n + 1);
            }} />
          </ClassroomDialog>}
        <div className="classroom-segmented" role="group" aria-label="Nội dung lớp">
          {classTabs.filter(([value]) => value !== "dashboard" || dashboardEnabled).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={tab === value} onClick={() => setTab(value)}>{label}</button>
          ))}
        </div>
        {tab === "sessions" && <div className="classroom-panel classroom-section">
          {!isArchived(cls) && <div className="classroom-actions"><button className="classroom-primary" type="button" onClick={() => setForm("session")}><Plus size={16} aria-hidden="true" />Thêm buổi học</button></div>}
          <UpcomingSessionsList sessions={cls.sessions} heading="Lịch buổi học của lớp" emptyText="Lớp chưa có buổi học." />
        </div>}
        {tab === "assignments" && <div className="assignment-page"><TeacherAssignmentList classId={classId} classNames={new Map([[classId, cls.name]])} /></div>}
        {dashboardEnabled && tab === "dashboard" && <ClassDashboard classId={classId} classRevision={revision} />}
      </>}
      {cls && tab === "students" && <section aria-labelledby="roster-title" className="classroom-panel classroom-table-wrap"><h2 id="roster-title">Học sinh trong lớp</h2>
        {roster.loading && <p role="status">Đang tải học sinh…</p>}
        {roster.error && <p role="alert" className="classroom-error">{roster.error}</p>}
        {roster.data && <>
          {roster.data.data.length ? <table className="classroom-table">
            <thead><tr><th scope="col">Học sinh</th><th scope="col">Vào lớp</th><th scope="col">Thao tác</th></tr></thead>
            <tbody>{roster.data.data.map((student) => <tr key={student.studentId}>
            <th scope="row">{student.fullName}</th>
            <td><time dateTime={student.joinedAt}>{new Date(student.joinedAt).toLocaleDateString("vi-VN")}</time></td>
            <td><button className="classroom-danger" type="button" disabled={busy || isArchived(cls)} onClick={() => {
              if (window.confirm(`Xóa ${student.fullName} khỏi lớp?`)) void action(async () => {
                await api.removeStudent(classId, student.studentId);
                if (roster.data?.data.length === 1 && rosterPage > 1) setRosterPage((n) => n - 1);
              }, "Đã xóa học sinh khỏi lớp.");
            }}>Xóa {student.fullName}</button></td>
          </tr>)}</tbody></table> : <p>Lớp chưa có học sinh.</p>}
          <PaginationControls label="Phân trang học sinh" pagination={roster.data.pagination} onPage={setRosterPage} disabled={busy || roster.loading} />
        </>}
      </section>}
    </div>
  );
}
