import { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PaginationControls } from "../../components/PaginationControls.tsx";
import { useResource } from "../../lib/useResource.ts";
import { AssignExamModal } from "./AssignExamModal.tsx";
import { AssignmentTiming } from "./AssignmentTiming.tsx";
import { skillLabels } from "./assignment.labels.ts";
import { listAssignments, listTeacherClasses } from "./assignment.api.ts";
import "./assignment.css";

export function TeacherAssignmentsPage() {
  const [search, setSearch] = useSearchParams();
  const classId = search.get("classId") ?? "";
  const [revision, setRevision] = useState(0);
  const [classRevision, setClassRevision] = useState(0);
  const [modal, setModal] = useState<{ open: boolean; classId: string } | null>(null);
  const [message, setMessage] = useState("");
  const classes = useResource(listTeacherClasses, classRevision);
  const activeClasses = classes.data?.some((cls) => cls.archivedAt === null);
  const selectedClass = classes.data?.find((cls) => cls.id === classId);
  const classNames = new Map(classes.data?.map((cls) => [cls.id, cls.name]));

  return (
    <div className="assignment-page">
      <div className="assignment-heading">
        <div>
          {selectedClass && <Link to={`/teacher/classes/${selectedClass.id}`}>← {selectedClass.name}</Link>}
          <h1>Bài được giao</h1>
        </div>
        <button className="assignment-primary" type="button" disabled={!activeClasses && !modal}
          onClick={() => {
            setMessage("");
            setModal((current) => ({ open: true, classId: current?.classId ?? classId }));
          }}>
          {modal ? "Tiếp tục giao bài" : "Giao bài"}
        </button>
      </div>
      {message && <p role="status" className="assignment-success">{message}</p>}
      {classes.error && <div className="assignment-panel">
        <p className="assignment-error" role="alert">{classes.error}</p>
        <button type="button" onClick={() => setClassRevision((value) => value + 1)}>Tải lại lớp</button>
      </div>}
      {classes.data?.length === 0 && <p>Bạn chưa có lớp để giao bài. <Link to="/teacher/classes">Tạo lớp</Link></p>}
      {!activeClasses && Boolean(classes.data?.length) && <p>Bạn cần một lớp đang hoạt động để giao bài.</p>}
      <label className="assignment-filter">
        Lọc theo lớp
        <select value={classId} onChange={(event) => setSearch(event.target.value ? { classId: event.target.value } : {})}>
          <option value="">Tất cả lớp</option>
          {classId && !selectedClass && <option value={classId}>Lớp đã chọn</option>}
          {classes.data?.map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
        </select>
      </label>
      <TeacherAssignmentList key={`${classId}:${revision}`} classId={classId} classNames={classNames} />
      {modal && classes.data && (
        <AssignExamModal classes={classes.data} classId={modal.classId} open={modal.open}
          onDismiss={(retainRequest) => setModal(retainRequest ? { ...modal, open: false } : null)}
          onAssigned={(assignment) => {
            setModal(null);
            setMessage(`Đã giao bài “${assignment.title}”.`);
            if (classId && classId !== assignment.classId) setSearch({ classId: assignment.classId });
            setRevision((value) => value + 1);
          }}
        />
      )}
    </div>
  );
}

function TeacherAssignmentList({ classId, classNames }: { classId: string; classNames: Map<string, string> }) {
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
      {data.data.length === 0 && <p className="assignment-panel">Chưa có bài đã giao.</p>}
      <ul className="assignment-list">
        {data.data.map((assignment) => (
          <li className="assignment-panel assignment-card" key={assignment.id}>
            <p className="assignment-meta">{skillLabels[assignment.skill]} {classNames.has(assignment.classId) && `· ${classNames.get(assignment.classId)}`}</p>
            <h2><Link to={`/teacher/assignments/${assignment.id}/submissions`}>{assignment.title}</Link></h2>
            <AssignmentTiming assignment={assignment} />
          </li>
        ))}
      </ul>
      {data.pagination.total > data.pagination.pageSize && (
        <PaginationControls pagination={data.pagination} onPage={setPage} label="Phân trang bài đã giao" />
      )}
    </>}
  </section>;
}
