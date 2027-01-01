import { AiSuggestionPanel } from "./AiSuggestionPanel.tsx";
import { useCallback, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ApiError } from "../../lib/api-client.ts";
import { useIdempotencyKey, withKey } from "../../lib/useIdempotencyKey.ts";
import { useResource } from "../../lib/useResource.ts";
import { SplitPane } from "../exam-room/SplitPane.tsx";
import { labels, loadWork, message, saveGrade, type Score, type Work } from "./writing.api.ts";
import "../exam-room/exam-room.css";
import "./grading.css";

export function TeacherGradingPage() {
  const { attemptId = "" } = useParams();
  const { state } = useLocation();
  return <div className="grading">
    <Link to="../.." relative="path">← Danh sách nộp bài</Link>
    <h1>Chấm bài Writing</h1>
    {typeof state?.student === "string" && <p>{state.student}</p>}
    <Submission key={attemptId} id={attemptId} />
  </div>;
}

// AC: AC2-US-GRD-03, AC1-US-GRD-09
function Submission({ id }: { id: string }) {
  const [revision, refresh] = useState(0);
  const load = useCallback(() => loadWork(id), [id]);
  const { data, loading, error } = useResource(load, revision);
  if (loading) return <p role="status">Đang tải bài làm…</p>;
  if (!data) return <p role="alert">{error} <button onClick={() => refresh(revision + 1)}>Thử lại</button></p>;
  return <SplitPane leftLabel="Bài làm" rightLabel="Phiếu chấm"
    left={<>
      <h2>Đề bài <span>Tối thiểu {data.minWords} từ</span></h2>
      <p className="essay">{data.prompt}</p>
      <h2>Bài làm <span>{data.wordCount} từ</span></h2>
      <p className="essay">{data.essay || "Học sinh nộp bài trống."}</p>
    </>}
    right={<Rubric work={data} reload={() => refresh(revision + 1)} />}
  />;
}

function fields(criteria: Score[]) {
  return (Object.keys(labels) as Score["criterion"][]).map(criterion => {
    const item = criteria.find(row => row.criterion === criterion);
    return { criterion, value: item?.score?.toFixed(1) ?? "", comment: item?.comment ?? "" };
  });
}

function valid(value: string) {
  return /^([0-8]([.,][05])?|9([.,]0)?)$/.test(value);
}

// AC: AC1-US-GRD-03, AC3-US-GRD-03, AC1-US-GRD-04, AC2-US-GRD-04
function Rubric({ work, reload }: { work: Work; reload: () => void }) {
  const [rows, setRows] = useState(() => fields(work.criteria));
  const [status, setStatus] = useState(work.gradeStatus);
  const [band, setBand] = useState(work.overallBand);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const keys = useIdempotencyKey();
  const published = status === "PUBLISHED";
  const locked = published || !!pending || conflict;
  const incomplete = rows.some(row => !row.value);
  const invalid = rows.some(row => row.value && !valid(row.value));

  function change(index: number, patch: { value?: string; comment?: string }) {
    edit(rows.map((row, i) => i === index ? { ...row, ...patch } : row));
  }

  function edit(next: typeof rows) {
    setRows(next);
    setStatus(null);
    setBand(null);
    setError("");
    keys.settle();
  }

  async function save(publish: boolean) {
    if (locked || invalid || (publish && incomplete)) return;
    if (publish) dialog.current?.close();
    setPending(publish ? "Đang công bố…" : "Đang lưu nháp…");
    setError("");
    const scores = rows.map(({ criterion, value, comment }) => ({
      criterion, comment, score: value ? Number(value.replace(",", ".")) : null,
    }));
    try {
      const result = publish
        ? await withKey(keys, key => saveGrade(work.attemptId, scores, key))
        : await saveGrade(work.attemptId, scores);
      setRows(fields(result.criteria));
      setStatus(result.status);
      setBand(result.overallBand);
    } catch (reason) {
      setConflict(reason instanceof ApiError && reason.code === "GRADE_ALREADY_PUBLISHED");
      setError(message(reason));
    } finally {
      setPending("");
    }
  }

  return <>
    {import.meta.env.VITE_FEATURE_AI_SUGGEST === "true" && !published && !conflict
      ? <AiSuggestionPanel attemptId={work.attemptId} locked={locked}
          canFill={rows.some(row => !row.value || !row.comment)}
          apply={scores => edit(rows.map(row => {
            const suggestion = scores.find(item => item.criterion === row.criterion);
            return suggestion ? {
              ...row,
              value: row.value || suggestion.score.toFixed(1),
              comment: row.comment || suggestion.comment,
            } : row;
          }))} />
      : <h2>Chấm theo 4 tiêu chí</h2>}
    <fieldset disabled={locked}>
      {rows.map(({ criterion, value, comment }, i) => {
        const bad = !!value && !valid(value);
        return <div key={criterion}>
          <label><b>{criterion}</b> {labels[criterion]}
            <input aria-label={`Điểm ${criterion}`} inputMode="decimal" placeholder="0–9"
              aria-invalid={bad} aria-describedby={bad ? criterion : undefined}
              value={value} onChange={e => change(i, { value: e.target.value })} />
          </label>
          {bad && <small role="alert" id={criterion}>Điểm từ 0 đến 9, bước 0,5.</small>}
          <textarea rows={2} aria-label={`Nhận xét ${criterion}`} placeholder={`Nhận xét ${criterion}`}
            value={comment} onChange={e => change(i, { comment: e.target.value })} />
        </div>;
      })}
    </fieldset>
    <footer>
      <div>Band tổng <strong>{band?.toFixed(1) ?? "—"}</strong></div>
      {!published && !conflict && <>
        <button disabled={locked || invalid} onClick={() => save(false)}>Lưu nháp</button>
        <button className="publish" disabled={locked || invalid || incomplete}
          onClick={() => dialog.current?.showModal()}>Công bố</button>
      </>}
      <div role="status">{pending || (published ? "Đã công bố" : status === "DRAFT" ? "Đã lưu nháp" : "")}</div>
      {error && <div role="alert">{error} {conflict && <button onClick={reload}>Tải lại kết quả</button>}</div>}
      {!published && !conflict && <small>Nhập đủ 4 điểm từ 0 đến 9, bước 0,5 để công bố. Chỉ giáo viên thấy bản nháp.</small>}
    </footer>
    <dialog ref={dialog} aria-labelledby="confirm-grade">
      <h2 id="confirm-grade">Công bố kết quả?</h2>
      <p>Học sinh sẽ thấy điểm và nhận xét. Bạn không thể sửa sau khi công bố.</p>
      <button onClick={() => dialog.current?.close()}>Hủy</button>{" "}
      <button className="publish" disabled={locked} onClick={() => save(true)}>Xác nhận công bố</button>
    </dialog>
  </>;
}
