import { useCallback, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PaginationControls } from "../../components/PaginationControls.tsx";
import { useIdempotencyKey, withKey } from "../../lib/useIdempotencyKey.ts";
import { useResource } from "../../lib/useResource.ts";
import * as api from "./exam.api.ts";
import type { ExamStatus, ExamSummary, Skill } from "./exam.types.ts";
import "./exam.css";

type StatusFilter = ExamStatus | "ALL";
type SkillFilter = Skill | "ALL";

const SKILL_LABEL: Record<Skill, string> = { READING: "Reading", WRITING: "Writing" };

export function ExamBadges({ exam }: { exam: ExamSummary }) {
  return (
    <>
      <span className={`exam-badge exam-badge-${exam.skill.toLowerCase()}`}>{SKILL_LABEL[exam.skill]}</span>
      <span className={`exam-badge exam-badge-${exam.status === "PUBLISHED" ? "published" : "draft"}`}>
        {exam.status === "PUBLISHED" ? "Đã xuất bản" : "Nháp"}
      </span>
      {exam.contentLocked && <span className="exam-badge exam-badge-locked">Đã khóa</span>}
    </>
  );
}

/**
 * Danh sách đề của Teacher (API-19) và tạo đề (API-18).
 * ExamSummary chỉ có tên, kỹ năng, trạng thái, khóa; lọc kỹ năng và tìm kiếm làm ở client (CR-09).
 */
export function ExamListPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [skill, setSkill] = useState<SkillFilter>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [title, setTitle] = useState("");
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState<Skill | null>(null);
  const createKey = useIdempotencyKey();
  const kindRef = useRef<Skill>("READING");
  const load = useCallback(
    () => api.listExams({ status: status === "ALL" ? undefined : status, page, pageSize: 20 }),
    [status, page],
  );
  const exams = useResource(load);

  const query = search.trim().toLowerCase();
  const rows = (exams.data?.data ?? []).filter(
    (exam) => (skill === "ALL" || exam.skill === skill) && (!query || exam.title.toLowerCase().includes(query)),
  );

  async function create(event: FormEvent<HTMLFormElement>, kind: Skill) {
    event.preventDefault();
    const name = title.trim();
    if (!name) {
      setCreateError("Nhập tiêu đề đề thi trước khi tạo.");
      return;
    }
    if (creating) return;
    setCreating(kind);
    setCreateError("");
    try {
      const exam = await withKey(createKey, (key) => api.createExam({ title: name, skill: kind }, key));
      navigate(`/teacher/exams/${exam.examId}`);
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : "Không tạo được đề.");
    } finally {
      setCreating(null);
    }
  }

  return (
    <div className="exam-page">
      <div className="exam-page-head">
        <div>
          <h1 style={{ fontSize: "1.5rem" }}>Đề thi</h1>
          {exams.data && <p className="exam-sub">{exams.data.pagination.total} đề</p>}
        </div>
      </div>

      <form className="exam-card exam-card-body" aria-labelledby="create-exam-title"
        onSubmit={(e) => void create(e, kindRef.current)}>
        <h2 id="create-exam-title" style={{ fontSize: "1rem" }}>Tạo đề mới</h2>
        <div className="exam-row" style={{ alignItems: "flex-end" }}>
          <div className="exam-field" style={{ flex: 1, minWidth: "16rem" }}>
            <label htmlFor="new-exam-title">Tiêu đề đề thi</label>
            <input id="new-exam-title" className="exam-input" value={title} maxLength={255}
              aria-invalid={createError ? true : undefined} aria-describedby={createError ? "new-exam-error" : undefined}
              onChange={(e) => setTitle(e.target.value)} />
          </div>
          <button type="submit" className="exam-btn" disabled={creating !== null} onClick={() => { kindRef.current = "WRITING"; }}>
            {creating === "WRITING" ? "Đang tạo…" : "+ Tạo đề Writing"}
          </button>
          <button type="submit" className="exam-btn exam-btn-primary" disabled={creating !== null} onClick={() => { kindRef.current = "READING"; }}>
            {creating === "READING" ? "Đang tạo…" : "+ Tạo đề Reading"}
          </button>
        </div>
        {createError && <p id="new-exam-error" role="alert" className="exam-error">{createError}</p>}
      </form>

      <div className="exam-row" style={{ justifyContent: "space-between" }}>
        <div className="exam-row">
          <div className="exam-segmented" role="group" aria-label="Lọc theo trạng thái">
            {([["ALL", "Tất cả"], ["DRAFT", "Nháp"], ["PUBLISHED", "Đã xuất bản"]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }}>{label}</button>
            ))}
          </div>
          <div className="exam-segmented" role="group" aria-label="Lọc theo kỹ năng">
            {([["ALL", "Mọi kỹ năng"], ["READING", "Reading"], ["WRITING", "Writing"]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={skill === value} onClick={() => setSkill(value)}>{label}</button>
            ))}
          </div>
        </div>
        <input className="exam-input" style={{ width: "16rem" }} type="search" placeholder="Tìm theo tên đề"
          aria-label="Tìm theo tên đề" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <section className="exam-card" aria-label="Danh sách đề" style={{ overflow: "hidden" }}>
        {exams.loading && <p role="status" style={{ padding: "1rem" }}>Đang tải đề…</p>}
        {exams.error && <p role="alert" className="exam-error" style={{ padding: "1rem" }}>{exams.error}</p>}
        {exams.data && (rows.length ? (
          <table className="exam-table">
            <thead>
              <tr><th scope="col">Tên đề</th><th scope="col">Kỹ năng</th><th scope="col">Trạng thái</th><th scope="col"><span className="sr-only">Thao tác</span></th></tr>
            </thead>
            <tbody>
              {rows.map((exam) => (
                <tr key={exam.examId}>
                  <td><Link to={`/teacher/exams/${exam.examId}`}>{exam.title}</Link></td>
                  <td><span className={`exam-badge exam-badge-${exam.skill.toLowerCase()}`}>{SKILL_LABEL[exam.skill]}</span></td>
                  <td className="exam-row">
                    <span className={`exam-badge exam-badge-${exam.status === "PUBLISHED" ? "published" : "draft"}`}>
                      {exam.status === "PUBLISHED" ? "Đã xuất bản" : "Nháp"}
                    </span>
                    {exam.contentLocked && <span className="exam-badge exam-badge-locked">Đã khóa</span>}
                  </td>
                  <td><Link to={`/teacher/exams/${exam.examId}`} className="exam-btn exam-btn-ghost exam-btn-sm" aria-label={`Sửa ${exam.title}`}>Sửa</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p style={{ padding: "1.25rem" }} className="exam-sub">
            {exams.data.data.length ? "Không có đề nào khớp bộ lọc." : "Chưa có đề nào. Soạn đề Reading theo 3 dạng câu, hoặc đề Writing Task 2. Đề phải xuất bản mới giao được."}
          </p>
        ))}
        {exams.data && <PaginationControls label="Phân trang đề" pagination={exams.data.pagination} onPage={setPage} disabled={exams.loading} />}
      </section>
    </div>
  );
}
