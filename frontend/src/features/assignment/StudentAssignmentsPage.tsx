import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PaginationControls } from "../../components/PaginationControls.tsx";
import { useResource } from "../../lib/useResource.ts";
import { AssignmentTime, AssignmentTiming } from "./AssignmentTiming.tsx";
import { skillLabels, statusLabels } from "./assignment.labels.ts";
import { getAssignment, listAssignments, listStudentClasses, type StudentAssignment } from "./assignment.api.ts";
import { nextAssignmentRefresh } from "./assignment.refresh.ts";
import "./assignment.css";

const assignmentStatuses = ["OPEN", "NOT_OPEN", "SUBMITTED", "GRADED", "OVERDUE"] as const;

function AssignmentStatus({ status }: { status: StudentAssignment["status"] }) {
  return <span className="assignment-badge" data-status={status}>{statusLabels[status]}</span>;
}

export function StudentAssignmentsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [filter, setFilter] = useState<StudentAssignment["status"] | "ALL">("ALL");
  const load = useCallback(() => listAssignments<StudentAssignment>({ page, pageSize: 10 }), [page]);
  const { data, loading, error } = useResource(load, revision);
  const { data: classes } = useResource(listStudentClasses);
  const classNames = new Map(classes?.map((cls) => [cls.id, cls.name]));
  const rows = data?.data.filter((assignment) => filter === "ALL" || assignment.status === filter) ?? [];

  useEffect(() => {
    if (!data) return;
    const delay = nextAssignmentRefresh(data.data);
    if (delay === null) return;
    const timeout = window.setTimeout(() => setRevision((value) => value + 1), delay);
    return () => window.clearTimeout(timeout);
  }, [data]);

  return (
    <div className="assignment-page">
      <div className="assignment-heading">
        <h1>Bài được giao</h1>
        <button type="button" disabled={loading} onClick={() => setRevision((value) => value + 1)}>Tải lại bài được giao</button>
      </div>
      {loading && <p role="status">Đang tải bài được giao…</p>}
      {error && <p className="assignment-error" role="alert">{error}</p>}
      {data && <>
        {data.data.length === 0 ? <div className="assignment-panel assignment-empty">
          <h2>Chưa có bài nào</h2><p className="assignment-meta">Bài giáo viên giao cho lớp của bạn sẽ hiện ở đây, kèm hạn nộp và trạng thái.</p>
        </div> : <>
          <div className="assignment-segmented" role="group" aria-label={data.pagination.total > data.pagination.pageSize ? "Lọc trạng thái trên trang này" : "Lọc theo trạng thái"}>
            {(["ALL", ...assignmentStatuses] as const).map((status) => <button key={status} type="button" aria-pressed={filter === status} onClick={() => setFilter(status)}>
              {status === "ALL" ? "Tất cả" : statusLabels[status]}
            </button>)}
          </div>
          {rows.length === 0 ? <p className="assignment-panel">Không có bài phù hợp trên trang này.</p> : <div className="assignment-panel assignment-table-wrap">
          <table className="assignment-table" aria-label="Bài được giao">
            <thead><tr><th scope="col">Bài luyện</th><th scope="col">Kỹ năng</th><th scope="col">Hạn nộp</th>
              <th scope="col">Thời lượng</th><th scope="col">Trạng thái</th><th scope="col" aria-label="Thao tác" /></tr></thead>
            <tbody>{rows.map((assignment) => {
              const href = `/student/assignments/${assignment.id}`;
              return (
                <tr key={assignment.id} aria-labelledby={`assignment-${assignment.id}`}>
                  <th scope="row"><Link id={`assignment-${assignment.id}`} to={href}>{assignment.title}</Link>
                    <small className="assignment-meta">{classNames.get(assignment.classId)}</small></th>
                  <td><span className="assignment-skill" data-skill={assignment.skill}>{skillLabels[assignment.skill]}</span></td>
                  <td><AssignmentTime value={assignment.deadline} /></td>
                  <td>{assignment.durationMinutes} phút</td>
                  <td><AssignmentStatus status={assignment.status} /></td>
                  <td>{assignment.attemptId && (assignment.status === "SUBMITTED" || assignment.status === "GRADED")
                    ? <Link className="assignment-primary" to={`/student/attempts/${assignment.attemptId}/result`}>Xem kết quả</Link>
                    : <button className="assignment-primary" type="button" disabled={!assignment.canStartOrResume}
                      onClick={() => navigate(href)}>
                      {assignment.attemptId && assignment.canStartOrResume ? "Tiếp tục" : "Bắt đầu"}
                    </button>}</td>
                </tr>
              );
            })}</tbody>
          </table>
          </div>}
        </>}
        {data.pagination.total > data.pagination.pageSize && (
          <PaginationControls pagination={data.pagination} onPage={setPage} label="Phân trang bài được giao" />
        )}
      </>}
    </div>
  );
}

export function StudentAssignmentDetailPage() {
  const { assignmentId = "" } = useParams();
  return <StudentAssignmentDetail key={assignmentId} assignmentId={assignmentId} />;
}

function StudentAssignmentDetail({ assignmentId }: { assignmentId: string }) {
  const [revision, setRevision] = useState(0);
  const load = useCallback(() => getAssignment<StudentAssignment>(assignmentId), [assignmentId]);
  const { data, loading, error } = useResource(load, revision);
  return (
    <div className="assignment-page">
      <Link to="/student/assignments">← Bài được giao</Link>
      {loading && <p role="status">Đang kiểm tra trạng thái bài…</p>}
      {error && <p role="alert" className="assignment-error">{error}</p>}
      {data && <section className="assignment-panel assignment-card">
        <div className="assignment-heading">
          <p className="assignment-meta">{skillLabels[data.skill]}</p>
          <AssignmentStatus status={data.status} />
        </div>
        <h1>{data.title}</h1>
        <AssignmentTiming assignment={data} />
        {data.canStartOrResume && <p>Phòng làm bài chưa khả dụng.</p>}
        {data.status === "OPEN" && !data.canStartOrResume && <p>Đã hết thời gian chỉnh sửa bài làm.</p>}
        {data.attemptId && (data.status === "SUBMITTED" || data.status === "GRADED") &&
          <Link className="assignment-primary" to={`/student/attempts/${data.attemptId}/result`}>Xem kết quả</Link>}
      </section>}
      <div>
        <button type="button" disabled={loading} onClick={() => setRevision((value) => value + 1)}>Kiểm tra lại trạng thái</button>
      </div>
    </div>
  );
}
