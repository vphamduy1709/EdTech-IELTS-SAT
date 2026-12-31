import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ApiError } from "../../lib/api-client.ts";
import { ClassroomDialog } from "./ClassroomDialog.tsx";
import { PaginationControls } from "../../components/PaginationControls.tsx";
import { UpcomingSessionsList } from "./UpcomingSessionsList.tsx";
import { useResource } from "../../lib/useResource.ts";
import * as api from "./classroom.api.ts";
import "./classroom.css";

export function StudentClassesPage() {
  const { classId } = useParams();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useSearchParams();
  const joinOpen = search.get("join") === "1";
  const [joinCode, setJoinCode] = useState("");
  const [preview, setPreview] = useState<api.JoinPreview | null>(null);
  const [previewCode, setPreviewCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const loadClasses = useCallback(() => api.listClasses({ page, pageSize: 10 }), [page]);
  const classes = useResource(loadClasses, revision);

  function setJoinOpen(open: boolean) {
    const next = new URLSearchParams(search);
    if (open) next.set("join", "1");
    else next.delete("join");
    setSearch(next, { replace: true });
  }

  function closeJoin() {
    if (busy) return;
    setJoinOpen(false);
    setPreview(null);
    setJoinCode("");
    setError("");
  }

  // UC-03 bước 2: tìm lớp theo mã, hiện tên lớp và tên giáo viên để xác nhận.
  // AC: AC1-US-CLS-03, AC2-US-CLS-03
  async function showPreview(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const code = joinCode.trim().toUpperCase();
    setPreview(null); setError(""); setMessage("");
    if (code.length !== 6) { setError("Nhập mã lớp gồm 6 ký tự."); return; }
    setBusy(true);
    try {
      setPreview(await api.previewJoin(code));
      setPreviewCode(code);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Không thể xem trước lớp."); }
    finally { setBusy(false); }
  }

  // UC-03 bước 3; luồng 2b: đã ở trong lớp thì báo đã tham gia và mở trang lớp, không ghi danh lần hai.
  // AC: AC1-US-CLS-03, AC2-US-CLS-03, AC3-US-CLS-03
  async function confirmJoin() {
    if (!preview || busy) return;
    setBusy(true); setError("");
    try {
      const result = await api.joinClass(previewCode);
      setMessage(result.alreadyJoined ? "Bạn đã tham gia lớp này." : "Đã tham gia lớp thành công.");
      setPreview(null); setJoinCode(""); setPage(1); setRevision((n) => n + 1);
      navigate(`/student/classes/${result.class.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể tham gia lớp.");
      // Mã vừa đổi hoặc lớp vừa lưu trữ: bắt buộc xem trước lại, không giữ xác nhận cũ.
      if (reason instanceof ApiError && reason.status === 404) setPreview(null);
    } finally { setBusy(false); }
  }

  return (
    <div className="classroom-page">
      <header className="classroom-heading">
        <div><h1>Lớp của tôi</h1>{classes.data && <p className="classroom-hint">{classes.data.pagination.total} lớp đang theo học</p>}</div>
        <button className="classroom-primary" type="button" onClick={() => setJoinOpen(true)}><KeyRound size={16} aria-hidden="true" />Tham gia lớp</button>
      </header>
      {message && <p role="status" className="classroom-success">{message}</p>}
      {joinOpen && <ClassroomDialog title="Tham gia lớp" onDismiss={closeJoin}>
        <form onSubmit={(event) => { void showPreview(event); }}>
          <label htmlFor="join-code">Mã lớp 6 ký tự</label>
          <input className="classroom-join-input" id="join-code" autoFocus value={joinCode} maxLength={32} autoComplete="off" disabled={busy} aria-invalid={!!error} aria-describedby={error ? "join-error" : undefined} onChange={(e) => { setJoinCode(e.target.value); setPreview(null); setError(""); }} />
          {error && <p id="join-error" role="alert" className="classroom-error">{error}</p>}
          {!preview && <div className="classroom-form-actions">
            <button type="button" disabled={busy} onClick={closeJoin}>Hủy</button>
            <button className="classroom-primary" type="submit" disabled={busy}>{busy ? "Đang xử lý…" : "Xem trước lớp"}</button>
          </div>}
        </form>
        {preview && <section className="classroom-confirm" aria-label="Xác nhận tham gia lớp">
          <h3>{preview.className}</h3><p>Giáo viên: {preview.teacherName}</p>
          <div className="classroom-form-actions"><button type="button" disabled={busy} onClick={() => setPreview(null)}>Quay lại</button>
            <button className="classroom-primary" type="button" disabled={busy} onClick={() => { void confirmJoin(); }}>Xác nhận tham gia</button></div>
        </section>}
      </ClassroomDialog>}
      {classId && <StudentClassDetail key={`${classId}-${revision}`} classId={classId} />}
      <section aria-label="Danh sách lớp">
        {classes.loading && <p role="status">Đang tải lớp…</p>}
        {classes.error && <div className="classroom-panel"><p role="alert" className="classroom-error">{classes.error}</p>
          <button type="button" onClick={() => setRevision((n) => n + 1)}>Tải lại danh sách lớp</button></div>}
        {classes.data && <>
          {classes.data.data.length ? <ul className="classroom-cards">{classes.data.data.map((cls) => <li key={cls.id} className="classroom-panel classroom-class-card">
            <div className="classroom-heading"><span className="classroom-icon"><GraduationCap size={18} aria-hidden="true" /></span><span className="classroom-badge">Band {cls.targetBand}</span></div>
            <div><h2><Link to={`/student/classes/${cls.id}`}>{cls.name}</Link></h2>{cls.description && <p className="classroom-hint">{cls.description}</p>}</div>
            <div className="classroom-actions classroom-card-foot">
              <Link className="classroom-button" to="/student/assignments">Bài được giao</Link>
              <Link className="classroom-button" to="/student/schedule">Lịch học</Link>
            </div>
          </li>)}</ul> : <div className="classroom-panel classroom-empty">Bạn chưa tham gia lớp nào. Nhập mã 6 ký tự do giáo viên gửi để vào lớp.</div>}
          <PaginationControls label="Phân trang lớp" pagination={classes.data.pagination} onPage={setPage} disabled={classes.loading} />
        </>}
      </section>
    </div>
  );
}

// AC: AC1-US-CLS-06
export function StudentSchedulePage() {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const loadSessions = useCallback(() => api.listUpcomingSessions({ page, pageSize: 10 }), [page]);
  const sessions = useResource(loadSessions, revision);

  return (
    <div className="classroom-page">
      <header className="classroom-heading">
        <div><h1>Lịch học</h1><p className="classroom-hint">Các buổi sắp tới của mọi lớp</p></div>
        <button type="button" disabled={sessions.loading} onClick={() => setRevision((n) => n + 1)}><CalendarDays size={16} aria-hidden="true" />Tải lại lịch học</button>
      </header>
      {sessions.loading && <p role="status">Đang tải lịch học…</p>}
      {sessions.error && <p role="alert" className="classroom-error">{sessions.error}</p>}
      {sessions.data && <>
        <UpcomingSessionsList sessions={sessions.data.data} />
        <PaginationControls label="Phân trang lịch học" pagination={sessions.data.pagination} onPage={setPage} disabled={sessions.loading} />
      </>}
    </div>
  );
}

function StudentClassDetail({ classId }: { classId: string }) {
  const load = useCallback(() => api.getClass(classId), [classId]);
  const detail = useResource(load);
  return <section className="classroom-panel" aria-label="Chi tiết lớp">
    {detail.loading && <p role="status">Đang tải thông tin lớp…</p>}
    {detail.error && <p role="alert" className="classroom-error">{detail.error}</p>}
    {detail.data && <><h2>{detail.data.name}</h2><p>{detail.data.description || "Chưa có mô tả."}</p>
      <p>Band mục tiêu: {detail.data.targetBand}</p>
      {detail.data.archivedAt && <p>Lớp đã được lưu trữ.</p>}
    </>}
  </section>;
}
import { CalendarDays, GraduationCap, KeyRound } from "lucide-react";
