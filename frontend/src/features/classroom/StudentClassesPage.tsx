import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApiError } from "../../lib/api-client.ts";
import { PaginationControls } from "./PaginationControls.tsx";
import { UpcomingSessionsList } from "./UpcomingSessionsList.tsx";
import { useResource } from "./useResource.ts";
import * as api from "./classroom.api.ts";
import "./classroom.css";

export function StudentClassesPage() {
  const { classId } = useParams();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [joinCode, setJoinCode] = useState("");
  const [preview, setPreview] = useState<api.JoinPreview | null>(null);
  const [previewCode, setPreviewCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const loadClasses = useCallback(() => api.listClasses({ page, pageSize: 10 }), [page]);
  const loadSessions = useCallback(() => api.listUpcomingSessions(), []);
  const classes = useResource(loadClasses, revision);
  const sessions = useResource(loadSessions, revision);

  async function showPreview(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const code = joinCode.trim().toUpperCase();
    setPreview(null); setError(""); setMessage("");
    if (code.length !== 6) { setError("Nhập mã lớp gồm 6 ký tự."); return; }
    setBusy(true);
    try {
      const next = await api.previewJoin(code);
      let alreadyMember = classes.data?.data.some((cls) => cls.id === next.classId) ?? false;
      if (!alreadyMember) {
        // Lớp có thể nằm ở trang danh sách khác. API-06 chỉ cho Student có enrollment xem.
        try {
          await api.getClass(next.classId);
          alreadyMember = true;
        } catch (reason) {
          if (!(reason instanceof ApiError && reason.status === 404)) throw reason;
        }
      }
      if (alreadyMember) {
        setMessage("Bạn đã tham gia lớp này.");
        navigate(`/student/classes/${next.classId}`);
      } else { setPreview(next); setPreviewCode(code); }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Không thể xem trước lớp."); }
    finally { setBusy(false); }
  }

  async function confirmJoin() {
    if (!preview || busy) return;
    setBusy(true); setError("");
    try {
      const result = await api.joinClass(previewCode);
      setMessage(result.alreadyJoined ? "Bạn đã tham gia lớp này." : "Đã tham gia lớp thành công.");
      setPreview(null); setJoinCode(""); setPage(1); setRevision((n) => n + 1);
      navigate(`/student/classes/${result.classId}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể tham gia lớp.");
      // Mã vừa đổi hoặc lớp vừa archive: bắt buộc xem trước lại, không giữ xác nhận cũ.
      if (reason instanceof ApiError && reason.status === 404) setPreview(null);
    } finally { setBusy(false); }
  }

  return (
    <div className="classroom-page">
      <h1>Lớp học của tôi</h1>
      {message && <p role="status">{message}</p>}
      <section className="classroom-panel" aria-labelledby="join-class-title"><h2 id="join-class-title">Tham gia lớp bằng mã</h2>
        <form onSubmit={(event) => { void showPreview(event); }}>
          <label htmlFor="join-code">Mã lớp 6 ký tự</label>
          <div className="classroom-toolbar">
            <input id="join-code" value={joinCode} maxLength={16} autoComplete="off" disabled={busy} aria-invalid={!!error} aria-describedby={error ? "join-error" : undefined} onChange={(e) => { setJoinCode(e.target.value); setPreview(null); setError(""); }} />
            <button type="submit" disabled={busy}>{busy ? "Đang xử lý…" : "Xem trước lớp"}</button>
          </div>
        </form>
        {error && <p id="join-error" role="alert" className="classroom-error">{error}</p>}
        {preview && <section className="classroom-confirm" aria-label="Xác nhận tham gia lớp">
          <h3>{preview.className}</h3><p>Giáo viên: {preview.teacherName}</p>
          <div className="classroom-toolbar"><button type="button" disabled={busy} onClick={() => { void confirmJoin(); }}>Xác nhận tham gia</button>
            <button type="button" disabled={busy} onClick={() => setPreview(null)}>Hủy</button></div>
        </section>}
      </section>
      <button type="button" disabled={classes.loading || sessions.loading || busy} onClick={() => setRevision((n) => n + 1)}>Tải lại lớp và lịch</button>
      {classId && <StudentClassDetail key={`${classId}-${revision}`} classId={classId} />}
      <section className="classroom-panel" aria-label="Danh sách lớp">
        <h2>Các lớp đang tham gia</h2>
        {classes.loading && <p role="status">Đang tải lớp…</p>}
        {classes.error && <p role="alert" className="classroom-error">{classes.error}</p>}
        {classes.data && <>
          {classes.data.data.length ? <ul className="classroom-cards">{classes.data.data.map((cls) => <li key={cls.id}>
            <Link to={`/student/classes/${cls.id}`}>{cls.name}</Link><p>Band mục tiêu: {cls.targetBand ?? "Chưa đặt"}</p>
          </li>)}</ul> : <p>Bạn chưa tham gia lớp nào trên trang này.</p>}
          <PaginationControls label="Phân trang lớp" pagination={classes.data.pagination} onPage={setPage} disabled={classes.loading} />
        </>}
      </section>
      {sessions.loading && <p role="status">Đang tải lịch học…</p>}
      {sessions.error && <p role="alert" className="classroom-error">{sessions.error}</p>}
      {sessions.data && <UpcomingSessionsList sessions={sessions.data} />}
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
      <p>Band mục tiêu: {detail.data.targetBand ?? "Chưa đặt"}</p>
      {detail.data.status === "archived" && <p>Lớp đã được lưu trữ.</p>}
    </>}
  </section>;
}
