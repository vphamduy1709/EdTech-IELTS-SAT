import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../../lib/api-client.ts";
import { ConfirmDialog } from "./ConfirmDialog.tsx";
import { ReadingExamEditor } from "./ReadingExamEditor.tsx";
import { WritingExamEditor, type WritingDraftState } from "./WritingExamEditor.tsx";
import * as api from "./exam.api.ts";
import type { Passage, SaveExamDraftInput, TeacherExam } from "./exam.types.ts";
import { firstIssueId, issuesFromDetails, nodeAnchor, questionAnchor, questionNumbers, toReadingDraft, type IssueMap } from "./examDraft.ts";
import { ExamBadges } from "./ExamListPage.tsx";
import "./exam.css";

interface Banner {
  kind: "error" | "warning" | "success";
  title: string;
  text?: string;
  targetId?: string | null;
}

type Busy = "save" | "publish" | "title" | null;

const message = (error: unknown) => (error instanceof Error ? error.message : "Không thể thực hiện thao tác.");
const timeLabel = (date: Date) => date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

export function ExamEditorPage() {
  const { examId = "" } = useParams();
  return <ExamEditor key={examId} examId={examId} />;
}

/** Trình soạn đề Teacher: API-20 tải, API-21 lưu nháp, API-22 xuất bản, API-23 sửa tiêu đề. */
function ExamEditor({ examId }: { examId: string }) {
  const [exam, setExam] = useState<TeacherExam | null>(null);
  const [loadError, setLoadError] = useState("");
  const [passages, setPassages] = useState<Passage[]>([]);
  const [writing, setWriting] = useState<WritingDraftState>({ prompt: "", minWords: "" });
  const [title, setTitle] = useState("");
  const [dirty, setDirty] = useState(false);
  const [issues, setIssues] = useState<IssueMap>({});
  const [writingIssues, setWritingIssues] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<Banner | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [confirmSave, setConfirmSave] = useState(false);
  const [scrollTarget, setScrollTarget] = useState<{ id: string } | null>(null);

  const applyExam = useCallback((next: TeacherExam) => {
    setExam(next);
    setTitle(next.title);
    if (next.skill === "READING") setPassages(next.passages);
    else setWriting({ prompt: next.prompt, minWords: String(next.minWords) });
    setDirty(false);
  }, []);

  useEffect(() => {
    let active = true;
    api.getExam(examId)
      .then((value) => { if (active) applyExam(value); })
      .catch((error: unknown) => { if (active) setLoadError(message(error)); });
    return () => { active = false; };
  }, [examId, applyExam]);

  // Còn thay đổi chưa lưu thì trình duyệt hỏi lại trước khi rời trang.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // Cuộn tới câu lỗi đầu tiên sau khi danh sách lỗi đã hiện ra (BR-EXM-06, UC-04 luồng 6a).
  useEffect(() => {
    if (!scrollTarget) return;
    const element = document.getElementById(questionAnchor(scrollTarget.id)) ?? document.getElementById(nodeAnchor(scrollTarget.id));
    element?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    element?.focus?.({ preventScroll: true });
  }, [scrollTarget]);

  if (loadError) {
    return (
      <div className="exam-page">
        <p role="alert" className="exam-author-banner exam-author-banner-error">{loadError}</p>
        <Link to="/teacher/exams">Về danh sách đề</Link>
      </div>
    );
  }
  if (!exam) return <div className="exam-page"><p role="status">Đang tải đề…</p></div>;

  const locked = exam.contentLocked;
  const numbers = exam.skill === "READING" ? questionNumbers(passages) : new Map<string, number>();
  const questionLabel = (id: string | null | undefined) => (id && numbers.has(id) ? `câu ${numbers.get(id)}` : "chỗ lỗi đầu tiên");

  // AC: AC3-US-EXM-04
  function draftBody(): SaveExamDraftInput | null {
    if (exam?.skill === "READING") return toReadingDraft(passages);
    const raw = writing.minWords.trim();
    if (raw === "") return { prompt: writing.prompt };
    const minWords = Number(raw);
    if (!Number.isInteger(minWords) || minWords < 1) {
      setWritingIssues({ minWords: "Số từ tối thiểu phải là số nguyên dương." });
      return null;
    }
    return { prompt: writing.prompt, minWords };
  }

  function showIssues(details: Record<string, string>, title: string, text: string) {
    if (exam?.skill === "WRITING") {
      setWritingIssues(details);
      setBanner({ kind: "error", title, text });
      return;
    }
    const next = issuesFromDetails(passages, details);
    const targetId = firstIssueId(next);
    setIssues(next);
    setBanner({ kind: "error", title, text: [text, ...(next.exam ?? [])].join(" "), targetId });
    if (targetId) setScrollTarget({ id: targetId });
  }

  // AC: AC3-US-EXM-05
  async function handleError(error: unknown) {
    if (error instanceof ApiError && error.code === "EXAM_LOCKED") {
      applyExam(await api.getExam(examId));
      setBanner({ kind: "warning", title: "Đề đã được giao nên nội dung bị khóa", text: "Thay đổi chưa được lưu. Chỉ sửa được tiêu đề." });
      return;
    }
    if (error instanceof ApiError && error.status === 422) {
      showIssues(error.fieldErrors, "Chưa lưu được nháp", error.message);
      return;
    }
    setBanner({ kind: "error", title: "Không thể lưu", text: message(error) });
  }

  async function save(): Promise<TeacherExam | null> {
    const body = draftBody();
    if (!body) return null;
    try {
      const saved = await api.saveDraft(examId, body);
      applyExam(saved);
      setSavedAt(new Date());
      setIssues({});
      setWritingIssues({});
      return saved;
    } catch (error) {
      await handleError(error);
      return null;
    }
  }

  async function run(kind: Busy, task: () => Promise<void>) {
    if (busy) return;
    setBusy(kind);
    try {
      await task();
    } finally {
      setBusy(null);
    }
  }

  // AC: AC2-US-EXM-05, AC5-US-EXM-05
  const onSave = () => run("save", async () => {
    setBanner(null);
    const saved = await save();
    if (saved) setBanner({ kind: "success", title: "Đã lưu nháp" });
  });

  // AC: AC1-US-EXM-05, AC4-US-EXM-05, AC2-US-EXM-04
  const onPublish = () => run("publish", async () => {
    setBanner(null);
    if (dirty && !(await save())) return;
    try {
      applyExam(await api.publishExam(examId));
      setIssues({});
      setWritingIssues({});
      setBanner({ kind: "success", title: "Đã xuất bản", text: "Đề đã sẵn sàng để giao cho lớp." });
    } catch (error) {
      if (error instanceof ApiError && error.code === "EXAM_INVALID") {
        const count = Object.keys(error.fieldErrors).length;
        showIssues(error.fieldErrors, `Chưa xuất bản được: còn ${count} lỗi cần sửa`, "Đề vẫn ở trạng thái Nháp. Sửa các mục được đánh dấu rồi bấm Xuất bản lại.");
      } else {
        await handleError(error);
      }
    }
  });

  // AC: AC3-US-EXM-05
  const onTitle = () => run("title", async () => {
    const next = title.trim();
    if (!next || next.length > 255) {
      setBanner({ kind: "error", title: "Tiêu đề phải có từ 1 đến 255 ký tự." });
      return;
    }
    try {
      const updated = await api.updateTitle(examId, next);
      setExam((current) => (current ? { ...current, title: updated.title } : current));
      setTitle(updated.title);
      setBanner({ kind: "success", title: "Đã đổi tiêu đề" });
    } catch (error) {
      setBanner({ kind: "error", title: "Không đổi được tiêu đề", text: message(error) });
    }
  });

  const markDirty = () => {
    setDirty(true);
    if (banner?.kind === "success") setBanner(null);
  };
  const titleChanged = title.trim() !== exam.title;
  const saveState = dirty ? "Có thay đổi chưa lưu" : savedAt ? `Đã lưu nháp lúc ${timeLabel(savedAt)}` : "Chưa có thay đổi";

  return (
    <div className="exam-page">
      <header className="exam-card exam-editor-head">
        <Link to="/teacher/exams" className="exam-btn exam-btn-ghost exam-btn-sm" aria-label="Về danh sách đề">←</Link>
        <div style={{ flex: 1, minWidth: "16rem" }}>
          <div className="exam-row">
            <input className="exam-title-input" aria-label="Tiêu đề đề thi" value={title} maxLength={255}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && titleChanged) void onTitle(); }} />
            {titleChanged && (
              <button type="button" className="exam-btn exam-btn-sm" disabled={busy !== null} onClick={() => void onTitle()}>Lưu tiêu đề</button>
            )}
          </div>
          <div className="exam-row exam-sub" style={{ paddingLeft: "0.375rem" }}>
            <ExamBadges exam={exam} />
            <span>{locked ? "Đã giao, nội dung bị khóa" : saveState}</span>
          </div>
        </div>
        {!locked && (
          <div className="exam-row">
            <button type="button" className="exam-btn exam-btn-sm" disabled={busy !== null || !dirty}
              onClick={() => (exam.status === "PUBLISHED" ? setConfirmSave(true) : void onSave())}>
              {busy === "save" ? "Đang lưu…" : "Lưu nháp"}
            </button>
            <button type="button" className="exam-btn exam-btn-primary exam-btn-sm" disabled={busy !== null || (exam.status === "PUBLISHED" && !dirty)}
              onClick={() => void onPublish()}>
              {busy === "publish" ? "Đang xuất bản…" : exam.status === "PUBLISHED" && !dirty ? "Đã xuất bản" : "Xuất bản"}
            </button>
          </div>
        )}
      </header>

      {locked && (
        <div className="exam-author-banner exam-author-banner-warning" role="status">
          <div>
            <strong>Đề đã được giao nên nội dung bị khóa</strong>
            <span>Chỉ sửa được tiêu đề để điểm các bài đã nộp không bị lệch.</span>
          </div>
        </div>
      )}
      {banner && (
        <div className={`exam-author-banner exam-author-banner-${banner.kind}`} role={banner.kind === "error" ? "alert" : "status"}>
          <div style={{ flex: 1 }}>
            <strong>{banner.title}</strong>
            {banner.text && <span>{banner.text}</span>}
          </div>
          {banner.targetId && (
            <button type="button" className="exam-btn exam-btn-sm" onClick={() => setScrollTarget({ id: banner.targetId! })}>
              Tới {questionLabel(banner.targetId)}
            </button>
          )}
        </div>
      )}

      {exam.skill === "READING" ? (
        <ReadingExamEditor passages={passages} locked={locked} issues={issues}
          onChange={(next) => { setPassages(next); markDirty(); }} />
      ) : (
        <WritingExamEditor value={writing} locked={locked} promptIssue={writingIssues.prompt} minWordsIssue={writingIssues.minWords}
          onChange={(next) => { setWriting(next); setWritingIssues({}); markDirty(); }} />
      )}

      {confirmSave && (
        <ConfirmDialog
          title="Lưu sẽ đưa đề về Nháp"
          message="Đề đang ở trạng thái Đã xuất bản. Sau khi lưu thay đổi, đề trở về Nháp và phải xuất bản lại trước khi giao."
          confirmLabel="Lưu và đưa về Nháp"
          onCancel={() => setConfirmSave(false)}
          onConfirm={() => { setConfirmSave(false); void onSave(); }}
        />
      )}
    </div>
  );
}
