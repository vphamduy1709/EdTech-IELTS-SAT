import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PaginationControls } from "../../components/PaginationControls.tsx";
import { useResource } from "../../lib/useResource.ts";
import { AssignmentTime, AssignmentTiming } from "./AssignmentTiming.tsx";
import { skillLabels } from "./assignment.labels.ts";
import { getAssignment, listSubmissions } from "./assignment.api.ts";
import "./assignment.css";

export function AssignmentSubmissionsPage() {
  const { assignmentId = "" } = useParams();
  return <Submissions key={assignmentId} assignmentId={assignmentId} />;
}

function Submissions({ assignmentId }: { assignmentId: string }) {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const loadDetail = useCallback(() => getAssignment(assignmentId), [assignmentId]);
  const loadRows = useCallback(() => listSubmissions(assignmentId, { page, pageSize: 20 }), [assignmentId, page]);
  const detail = useResource(loadDetail, revision);
  const submissions = useResource(loadRows, revision);
  const error = detail.error || submissions.error;

  return (
    <div className="assignment-page">
      <Link to={detail.data ? `/teacher/assignments?classId=${detail.data.classId}` : "/teacher/assignments"}>← Bài được giao</Link>
      <h1>Danh sách nộp bài</h1>
      {detail.data && <section className="assignment-panel">
        <p className="assignment-meta">{skillLabels[detail.data.skill]}</p>
        <h2>{detail.data.title}</h2>
        <AssignmentTiming assignment={detail.data} />
      </section>}
      <div>
        <button type="button" disabled={detail.loading || submissions.loading}
          onClick={() => setRevision((value) => value + 1)}>Tải lại danh sách nộp</button>
      </div>
      {(detail.loading || submissions.loading) && <p role="status">Đang tải danh sách nộp…</p>}
      {error && <p className="assignment-error" role="alert">{error}</p>}
      {submissions.data && <>
        {submissions.data.data.length === 0 ? <p className="assignment-panel">Chưa có học sinh trong danh sách nộp.</p> : (
          <div className="assignment-panel assignment-table-wrap">
            <table className="assignment-table" aria-label="Kết quả nộp bài">
              <thead>
                <tr><th scope="col">Học sinh</th><th scope="col">Trạng thái</th><th scope="col">Thời điểm nộp</th><th scope="col">Band</th></tr>
              </thead>
              <tbody>
                {submissions.data.data.map((row) => (
                  <tr key={row.studentId}>
                    <th scope="row">{row.fullName}</th>
                    <td><span className="assignment-badge" data-status={row.status}>{row.status === "SUBMITTED" ? "Đã nộp" : "Chưa nộp"}</span></td>
                    <td>{row.submittedAt ? <AssignmentTime value={row.submittedAt} /> : "—"}</td>
                    <td>{row.band ?? "—"} {row.gradeStatus === "DRAFT" && <small>(nháp)</small>}</td>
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
