import { ClipboardList, Send } from "lucide-react";
import { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PaginationControls } from "../../components/PaginationControls.tsx";
import { useResource } from "../../lib/useResource.ts";
import { AssignExamForm } from "./AssignExamForm.tsx";
import { AssignmentTime } from "./AssignmentTiming.tsx";
import { skillLabels } from "./assignment.labels.ts";
import { listAssignments, listTeacherClasses } from "./assignment.api.ts";
import "./assignment.css";

export function TeacherAssignmentsPage() {
  const [search, setSearch] = useSearchParams();
  const classId = search.get("classId") ?? "";
  const compose = search.get("action") === "assign";
  const listQuery: Record<string, string> = classId ? { classId } : {};
  const [revision, setRevision] = useState(0);
  const [classRevision, setClassRevision] = useState(0);
  const [pendingFormClassId, setPendingFormClassId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const classes = useResource(listTeacherClasses, classRevision);
  const activeClasses = classes.data?.some((cls) => cls.archivedAt === null);
  const selectedClass = classes.data?.find((cls) => cls.id === classId);
  const classNames = new Map(classes.data?.map((cls) => [cls.id, cls.name]));
  const formClassId = pendingFormClassId ?? classId;

  function openForm() {
    setMessage("");
    setSearch({ ...listQuery, action: "assign" });
  }

  return (
    <div className="assignment-page">
      <div className="assignment-heading">
        <div>
          {compose ? <Link className="assignment-crumb" to={{ search: new URLSearchParams(listQuery).toString() }}>← Bài đã giao</Link>
            : selectedClass && <Link className="assignment-crumb" to={`/teacher/classes/${selectedClass.id}`}>← {selectedClass.name}</Link>}
          <h1>{compose ? "Giao bài" : "Bài đã giao"}</h1>
          {compose && <p className="assignment-meta">Chọn đề đã xuất bản, lớp và khoảng thời gian làm bài.</p>}
        </div>
        {!compose && <button className="assignment-primary" type="button" disabled={!activeClasses && pendingFormClassId === null} onClick={openForm}>
          <Send aria-hidden="true" size={16} />{pendingFormClassId === null ? "Giao bài" : "Tiếp tục giao bài"}
        </button>}
      </div>
      {!compose && message && <p role="status" className="assignment-success">{message}</p>}
      {classes.loading && compose && <p role="status">Đang tải lớp…</p>}
      {classes.error && <div className="assignment-panel">
        <p className="assignment-error" role="alert">{classes.error}</p>
        <button type="button" onClick={() => setClassRevision((value) => value + 1)}>Tải lại lớp</button>
      </div>}
      {classes.data?.length === 0 && <p>Bạn chưa có lớp để giao bài. <Link to="/teacher/classes">Tạo lớp</Link></p>}
      {!activeClasses && Boolean(classes.data?.length) && <p>Bạn cần một lớp đang hoạt động để giao bài.</p>}
      {!compose && <label className="assignment-filter">
        Lọc theo lớp
        <select value={classId} onChange={(event) => setSearch(event.target.value ? { classId: event.target.value } : {})}>
          <option value="">Tất cả lớp</option>
          {classId && !selectedClass && <option value={classId}>Lớp đã chọn</option>}
          {classes.data?.map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
        </select>
      </label>}
      {!compose && <TeacherAssignmentList key={`${classId}:${revision}`} classId={classId} classNames={classNames} />}
      {(compose || pendingFormClassId !== null) && classes.data && (
        <div hidden={!compose}>
          <AssignExamForm key={formClassId} classes={classes.data} classId={formClassId}
            onUncertain={() => setPendingFormClassId(formClassId)}
            onDismiss={(retainRequest) => {
              setPendingFormClassId(retainRequest ? formClassId : null);
              setSearch(listQuery, { replace: true });
            }}
            onAssigned={(assignment) => {
              setPendingFormClassId(null);
              setMessage(`Đã giao bài “${assignment.title}”.`);
              setSearch(classId ? { classId: assignment.classId } : {}, { replace: true });
              setRevision((value) => value + 1);
            }}
          />
        </div>
      )}
    </div>
  );
}

export function TeacherAssignmentList({ classId, classNames }: { classId: string; classNames: Map<string, string> }) {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const load = useCallback(() => listAssignments({ classId: classId || undefined, page, pageSize: 10 }), [classId, page]);
  const { data, loading, error } = useResource(load, revision);
  return <section aria-label="Danh sách bài đã giao">
    {loading && <p role="status">Đang tải bài đã giao…</p>}
    {error && <div className="assignment-panel">
      <p className="assignment-error" role="alert">{error}</p>
      <button type="button" onClick={() => setRevision((value) => value + 1)}>Tải lại bài đã giao</button>
    </div>}
    {data && <>
      {data.data.length === 0 ? <div className="assignment-panel assignment-empty">
        <ClipboardList aria-hidden="true" /><h2>Chưa giao bài nào</h2>
        <p className="assignment-meta">Giao một đề đã xuất bản cho lớp, kèm thời điểm mở, hạn nộp và thời lượng.</p>
      </div> : <div className="assignment-panel assignment-table-wrap">
        <table className="assignment-table" aria-label="Bài đã giao">
          <thead><tr><th scope="col">Bài</th><th scope="col">Mở</th><th scope="col">Hạn nộp</th></tr></thead>
          <tbody>{data.data.map((assignment) => (
            <tr key={assignment.id}>
              <th scope="row"><div className="assignment-table-title">
                <span className="assignment-skill" data-skill={assignment.skill}>{skillLabels[assignment.skill]}</span>
                <div><Link to={`/teacher/assignments/${assignment.id}/submissions`}>{assignment.title}</Link>
                  <span className="assignment-meta">{classNames.get(assignment.classId)}</span></div>
              </div></th>
              <td><AssignmentTime value={assignment.opensAt} /></td>
              <td><AssignmentTime value={assignment.deadline} /><small className="assignment-meta">{assignment.durationMinutes} phút</small></td>
            </tr>
          ))}</tbody>
        </table>
      </div>}
      {data.pagination.total > data.pagination.pageSize && (
        <PaginationControls pagination={data.pagination} onPage={setPage} label="Phân trang bài đã giao" />
      )}
    </>}
  </section>;
}
