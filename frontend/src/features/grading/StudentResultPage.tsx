import { useCallback, useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { ApiError } from "../../lib/api-client.ts";
import { useResource } from "../../lib/useResource.ts";
import { getReadingReview, getStudentResult, type ReadingReview } from "./grading.api.ts";
import "./student-result.css";

const names = { TR: "Task Response", CC: "Coherence & Cohesion", LR: "Lexical Resource", GRA: "Grammatical Range & Accuracy" };

export function StudentResultRoute() {
  const { attemptId } = useParams();
  return attemptId ? <StudentResultPage attemptId={attemptId} /> : <Navigate to="/student/assignments" replace />;
}

export function StudentResultPage({ attemptId }: { attemptId: string }) {
  return <StudentResultContent key={attemptId} attemptId={attemptId} />;
}

function StudentResultContent({ attemptId }: { attemptId: string }) {
  const [revision, setRevision] = useState(0);
  const [reviewRevision, setReviewRevision] = useState(0);
  const [review, setReview] = useState<ReadingReview | null>(null);
  const [reviewState, setReviewState] = useState<"loading" | "locked" | "error" | "available">("loading");
  const [onlyWrong, setOnlyWrong] = useState(false);
  const load = useCallback(() => getStudentResult(attemptId), [attemptId]);
  const { data, loading, error } = useResource(load, revision);

  useEffect(() => {
    if (data?.skill !== "READING") return;
    let active = true;
    setReview(null);
    setReviewState("loading");
    getReadingReview(attemptId).then((value) => {
      if (!active) return;
      setReview(value);
      setReviewState("available");
    }).catch((reason: unknown) => {
      if (!active) return;
      setReview(null);
      setReviewState(reason instanceof ApiError && reason.code === "REVIEW_NOT_AVAILABLE" ? "locked" : "error");
    });
    return () => { active = false; };
  }, [attemptId, data, reviewRevision]);

  function refreshReview() {
    setReview(null);
    setReviewState("loading");
    setReviewRevision((value) => value + 1);
  }

  return <div className="student-result-page">
    <div className="student-result-heading"><h1>Kết quả bài làm</h1><button type="button" onClick={() => { setReview(null); setRevision((value) => value + 1); }}>Tải lại kết quả</button></div>
    {loading && <p role="status">Đang tải kết quả…</p>}
    {error && <p role="alert" className="student-result-error">Không thể tải kết quả. Vui lòng thử lại.</p>}
    {data?.skill === "READING" && <div className="student-result-grid">
      <section className="student-result-card student-result-summary" aria-label="Điểm Reading">
        <h2>Band Reading</h2><strong className="student-result-band">{data.band.toFixed(1)}</strong>
        <dl><dt>Câu đúng</dt><dd>{data.rawCorrect} / {data.totalQuestions}</dd></dl><p>Đã chấm tự động</p>
      </section>
      <section className="student-result-card" aria-label="Xem đáp án Reading">
        {reviewState === "loading" && <p role="status">Đang kiểm tra quyền xem đáp án…</p>}
        {reviewState === "locked" && <><h2>Đáp án hiện sau deadline</h2><p>Bạn chỉ thấy điểm cho đến khi hết hạn bài giao và 30 giây ân hạn.</p></>}
        {reviewState === "error" && <p role="alert" className="student-result-error">Không thể kiểm tra đáp án lúc này. Vui lòng thử lại.</p>}
        {reviewState === "available" && review && <>
          <div className="student-result-heading"><h2>Đáp án từng câu</h2><button type="button" aria-pressed={onlyWrong} onClick={() => setOnlyWrong(!onlyWrong)}>{onlyWrong ? "Tất cả" : "Chỉ câu sai"}</button></div>
          {review.questions.length === 0 ? <p>Chưa có câu hỏi để xem lại.</p> : onlyWrong && review.questions.every((question) => question.correct) ? <p>Không có câu sai.</p> : <div className="student-result-table-wrap"><table><thead><tr><th scope="col">Câu</th><th scope="col">Bạn trả lời</th><th scope="col">Đáp án đúng</th><th scope="col">Kết quả</th></tr></thead>
            <tbody>{review.questions.filter((question) => !onlyWrong || !question.correct).map((question) => <tr key={question.questionId}><th scope="row">Câu {question.number}</th><td>{question.studentAnswerLabel ?? "Bỏ trống"}</td><td>{question.correctAnswerLabels.join(" / ")}</td><td>{question.correct ? "Đúng" : "Sai"}</td></tr>)}</tbody></table></div>}
        </>}
        <button type="button" disabled={reviewState === "loading"} onClick={refreshReview}>Kiểm tra lại đáp án</button>
      </section>
    </div>}
    {data?.skill === "WRITING" && data.status === "SUBMITTED" && <section className="student-result-card"><h2>Bài Writing đang chờ chấm</h2><p>Giáo viên chưa công bố kết quả.</p></section>}
    {data?.skill === "WRITING" && data.status === "GRADED" && <section className="student-result-card"><h2>Band Writing</h2><strong className="student-result-band">{data.band.toFixed(1)}</strong><div className="student-result-criteria">{data.publishedCriteria.map((item) => <article key={item.criterion}><h3>{item.criterion} — {names[item.criterion]}</h3><strong>{item.score.toFixed(1)}</strong><p>{item.comment || "Chưa có nhận xét."}</p></article>)}</div></section>}
  </div>;
}
