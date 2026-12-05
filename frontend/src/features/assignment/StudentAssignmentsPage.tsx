import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PaginationControls } from "../../components/PaginationControls.tsx";
import { useResource } from "../../lib/useResource.ts";
import { AssignmentTiming } from "./AssignmentTiming.tsx";
import { skillLabels, statusLabels } from "./assignment.labels.ts";
import { getAssignment, listAssignments, listStudentClasses, type StudentAssignment } from "./assignment.api.ts";
import { nextAssignmentRefresh } from "./assignment.refresh.ts";
import "./assignment.css";

function AssignmentStatus({ status }: { status: StudentAssignment["status"] }) {
  return <span className="assignment-badge" data-status={status}>{statusLabels[status]}</span>;
}

export function StudentAssignmentsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const load = useCallback(() => listAssignments<StudentAssignment>({ page, pageSize: 10 }), [page]);
  const { data, loading, error } = useResource(load, revision);
  const { data: classes } = useResource(listStudentClasses);
  const classNames = new Map(classes?.map((cls) => [cls.id, cls.name]));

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
        {data.data.length === 0 && <p className="assignment-panel">Chưa có bài được giao.</p>}
        <div className="assignment-list">
          {data.data.map((assignment) => {
            const href = `/student/assignments/${assignment.id}`;
            return (
              <article className="assignment-panel assignment-card" key={assignment.id} aria-labelledby={`assignment-${assignment.id}`}>
                <div className="assignment-heading">
                  <p className="assignment-meta">{skillLabels[assignment.skill]} {classNames.has(assignment.classId) && `· ${classNames.get(assignment.classId)}`}</p>
                  <AssignmentStatus status={assignment.status} />
                </div>
                <h2 id={`assignment-${assignment.id}`}><Link to={href}>{assignment.title}</Link></h2>
                <AssignmentTiming assignment={assignment} />
                <div>
                  <button className="assignment-primary" type="button"
                    disabled={!assignment.canStartOrResume}
                    onClick={() => navigate(href)}>
                    {assignment.attemptId && assignment.canStartOrResume ? "Tiếp tục" : "Bắt đầu"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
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
      </section>}
      <div>
        <button type="button" disabled={loading} onClick={() => setRevision((value) => value + 1)}>Kiểm tra lại trạng thái</button>
      </div>
    </div>
  );
}
