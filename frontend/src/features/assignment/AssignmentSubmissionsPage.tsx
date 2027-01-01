import { useCallback, useState } from "react";
import { CalendarClock, CircleCheck, Clock, Users } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { PaginationControls } from "../../components/PaginationControls.tsx";
import { useResource } from "../../lib/useResource.ts";
import { AssignmentTime } from "./AssignmentTiming.tsx";
import { skillLabels } from "./assignment.labels.ts";
import { getAssignment, listSubmissions, listTeacherClasses } from "./assignment.api.ts";
import "./assignment.css";

export function AssignmentSubmissionsPage() {
  const { assignmentId = "" } = useParams();
  return <Submissions key={assignmentId} assignmentId={assignmentId} />;
}

// AC: AC1-US-ASG-04
function Submissions({ assignmentId }: { assignmentId: string }) {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [filter, setFilter] = useState<"ALL" | "SUBMITTED" | "NOT_SUBMITTED">("ALL");
  const loadDetail = useCallback(() => getAssignment(assignmentId), [assignmentId]);
  const loadRows = useCallback(() => listSubmissions(assignmentId, { page, pageSize: 20 }), [assignmentId, page]);
  const detail = useResource(loadDetail, revision);
  const submissions = useResource(loadRows, revision);
  const { data: classes } = useResource(listTeacherClasses);
  const className = classes?.find((item) => item.id === detail.data?.classId)?.name;
  const error = detail.error || submissions.error;
  const entries = submissions.data?.data ?? [];
  const submitted = entries.filter((row) => row.status === "SUBMITTED").length;
  const rows = entries.filter((row) => filter === "ALL" || row.status === filter);
  const pageLabel = submissions.data && submissions.data.pagination.total > submissions.data.pagination.pageSize ? " (trang này)" : "";

  return (
    <div className="assignment-page">
      <div className="assignment-heading">
        <div>
          <Link className="assignment-crumb" to={detail.data ? `/teacher/assignments?classId=${detail.data.classId}` : "/teacher/assignments"}>← Bài đã giao</Link>
          <h1>{detail.data?.title ?? "Danh sách nộp bài"}</h1>
          {detail.data && <p className="assignment-meta">
            {className ?? skillLabels[detail.data.skill]} · Mở <AssignmentTime value={detail.data.opensAt} /> · Hạn nộp <AssignmentTime value={detail.data.deadline} /> · {detail.data.durationMinutes} phút
          </p>}
        </div>
        <button type="button" disabled={detail.loading || submissions.loading}
          onClick={() => setRevision((value) => value + 1)}>Tải lại danh sách nộp</button>
      </div>
      {(detail.loading || submissions.loading) && <p role="status">Đang tải danh sách nộp…</p>}
      {error && <p className="assignment-error" role="alert">{error}</p>}
      {submissions.data && <>
        <dl className="assignment-stats">
          <div className="assignment-panel"><dt>Học sinh <Users aria-hidden="true" size={18} /></dt><dd>{submissions.data.pagination.total}</dd></div>
          <div className="assignment-panel"><dt>Đã nộp{pageLabel} <CircleCheck aria-hidden="true" size={18} /></dt><dd>{submitted}</dd></div>
          <div className="assignment-panel"><dt>Chưa nộp{pageLabel} <Clock aria-hidden="true" size={18} /></dt><dd>{entries.length - submitted}</dd></div>
          {detail.data && <div className="assignment-panel"><dt>Hạn nộp <CalendarClock aria-hidden="true" size={18} /></dt><dd><AssignmentTime value={detail.data.deadline} /></dd></div>}
        </dl>
        {entries.length > 0 && <div className="assignment-segmented" role="group" aria-label="Lọc danh sách nộp trên trang này">
          {([["ALL", "Tất cả"], ["SUBMITTED", "Đã nộp"], ["NOT_SUBMITTED", "Chưa nộp"]] as const).map(([status, label]) => (
            <button key={status} type="button" aria-pressed={filter === status} onClick={() => setFilter(status)}>{label}</button>
          ))}
        </div>}
        {rows.length === 0 ? <p className="assignment-panel">{entries.length ? "Không có học sinh phù hợp trên trang này." : "Chưa có học sinh trong danh sách nộp."}</p> : (
          <div className="assignment-panel assignment-table-wrap">
            <table className="assignment-table" aria-label="Kết quả nộp bài">
              <thead>
                <tr><th scope="col">Học sinh</th><th scope="col">Trạng thái</th><th scope="col">Nộp lúc</th><th scope="col">Điểm</th></tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.studentId}>
                    <th scope="row">{row.fullName}</th>
                    <td><span className="assignment-badge" data-status={row.status}>{row.status === "SUBMITTED" ? "Đã nộp" : "Chưa nộp"}</span></td>
                    <td>{row.submittedAt ? <AssignmentTime value={row.submittedAt} /> : "—"}</td>
                    <td>{row.band ?? "—"} {row.gradeStatus === "DRAFT" && <small>(nháp)</small>}
                      {detail.data?.skill === "WRITING" && row.status === "SUBMITTED" && row.attemptId && (
                        <> <Link to={`${row.attemptId}/grading`} state={{ student: row.fullName }}>
                          {row.gradeStatus === "PUBLISHED" ? "Xem bài" : row.gradeStatus === "DRAFT" ? "Chấm tiếp" : "Chấm bài"}
                        </Link></>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {submissions.data.pagination.total > submissions.data.pagination.pageSize && (
          <PaginationControls pagination={submissions.data.pagination} onPage={setPage} label="Phân trang danh sách nộp" />
        )}
      </>}
    </div>
  );
}
