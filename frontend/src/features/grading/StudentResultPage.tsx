import { useCallback, useEffect, useState } from "react";
import { Check, ChevronRight, Lock, RefreshCw, Trophy, X } from "lucide-react";
import { Link, Navigate, useInRouterContext, useParams } from "react-router-dom";
import { ApiError } from "../../lib/api-client.ts";
import { useResource } from "../../lib/useResource.ts";
import { getReadingReview, getStudentResult, type ReadingReview, type StudentResult } from "./grading.api.ts";
import "./student-result.css";

const names = { TR: "Task Response", CC: "Coherence & Cohesion", LR: "Lexical Resource", GRA: "Grammatical Range & Accuracy" };

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function formatDateTime(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${dateFormatter.format(date)} · ${timeFormatter.format(date)}`;
}

function resultHeading(data: StudentResult | null): { title: string; subtitle: string | null } {
  if (!data || (data.skill === "WRITING" && data.status === "SUBMITTED")) {
    return { title: "Kết quả bài làm", subtitle: null };
  }
  const title = data.examTitle?.trim() || "Kết quả bài làm";
  const parts: string[] = [];
  if (data.className?.trim()) parts.push(data.className.trim());
  const submitted = data.submittedAt ? formatDateTime(data.submittedAt) : null;
  if (submitted) parts.push(`Nộp ${submitted}`);
  return { title, subtitle: parts.length > 0 ? parts.join(" · ") : null };
}

export function StudentResultRoute() {
  const { attemptId } = useParams();
  return attemptId ? <StudentResultPage attemptId={attemptId} /> : <Navigate to="/student/assignments" replace />;
}

export function StudentResultPage({ attemptId }: { attemptId: string }) {
  return <StudentResultContent key={attemptId} attemptId={attemptId} />;
}

function StudentResultContent({ attemptId }: { attemptId: string }) {
  const inRouter = useInRouterContext();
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

  const { title, subtitle } = resultHeading(data);
  const accuracy = data?.skill === "READING" && data.totalQuestions > 0
    ? Math.round((data.rawCorrect / data.totalQuestions) * 100)
    : 0;
  const targetMet = data?.skill === "READING" && data.targetBand != null && data.band >= data.targetBand;
  const wrongCount = review ? review.questions.filter((question) => !question.correct).length : 0;
  const visibleQuestions = review
    ? review.questions.filter((question) => !onlyWrong || !question.correct)
    : [];
  const availableLabel = data?.skill === "READING" && data.reviewAvailableAt
    ? formatDateTime(data.reviewAvailableAt)
    : null;

  return (
    <div className="student-result-page">
      <header className="student-result-head">
        <div className="student-result-head-main">
          <nav className="student-result-crumbs" aria-label="Đường dẫn">
            {inRouter
              ? <Link to="/student/assignments">Bài được giao</Link>
              : <a href="/student/assignments">Bài được giao</a>}
            <ChevronRight size={14} aria-hidden="true" />
            <span>Kết quả bài làm</span>
          </nav>
          <h1>{title}</h1>
          {subtitle && <p className="student-result-sub">{subtitle}</p>}
        </div>
        <button
          type="button"
          className="student-result-ghost-btn"
          onClick={() => { setReview(null); setRevision((value) => value + 1); }}
        >
          <RefreshCw size={14} aria-hidden="true" />
          Tải lại kết quả
        </button>
      </header>

      {loading && <p role="status" className="student-result-status">Đang tải kết quả…</p>}
      {error && <p role="alert" className="student-result-error">Không thể tải kết quả. Vui lòng thử lại.</p>}

      {data?.skill === "READING" && (
        <div className="student-result-grid">
          <section className="student-result-card student-result-summary" data-hero="" aria-label="Điểm Reading">
            <div className="student-result-band-row">
              <div>
                <h2 className="student-result-label">Band Reading</h2>
                <strong className="student-result-band">{data.band.toFixed(1)}</strong>
              </div>
              {targetMet && (
                <span className="student-result-badge student-result-badge--vivid">
                  <Trophy size={13} aria-hidden="true" />
                  Đạt mục tiêu
                </span>
              )}
            </div>

            <div className="student-result-accuracy">
              <div className="student-result-accuracy-row">
                <span>Tỉ lệ chính xác</span>
                <strong className="student-result-num">{accuracy}%</strong>
              </div>
              <div className="student-result-progress" role="progressbar" aria-label="Tỉ lệ chính xác" aria-valuenow={accuracy} aria-valuemin={0} aria-valuemax={100}>
                <div className="student-result-progress-fill" style={{ width: `${accuracy}%` }} />
              </div>
            </div>

            <dl className="student-result-metrics">
              <div className="student-result-metric">
                <dt>Câu đúng</dt>
                <dd>{data.rawCorrect} / {data.totalQuestions}</dd>
              </div>
              <div className="student-result-metric">
                <dt>Thời gian</dt>
                <dd>{data.elapsedMinutes != null ? `${data.elapsedMinutes} phút` : "—"}</dd>
              </div>
            </dl>

            <p className="student-result-auto-pill">
              <Check size={14} aria-hidden="true" />
              Đã chấm tự động
            </p>
          </section>

          <section className="student-result-card student-result-review" aria-label="Xem đáp án Reading">
            {reviewState === "loading" && (
              <div className="student-result-empty">
                <p role="status" className="student-result-status">Đang kiểm tra quyền xem đáp án…</p>
              </div>
            )}

            {reviewState === "locked" && (
              <div className="student-result-empty">
                <span className="student-result-empty-icon" aria-hidden="true">
                  <Lock size={20} />
                </span>
                <h2>Đáp án hiện sau deadline</h2>
                <p>
                  {availableLabel
                    ? `Bạn xem được đáp án từng câu sau ${availableLabel} (hết hạn bài giao + 30 giây ân hạn). Bây giờ bạn chỉ thấy điểm.`
                    : "Bạn chỉ thấy điểm cho đến khi hết hạn bài giao và 30 giây ân hạn."}
                </p>
                <button type="button" className="student-result-ghost-btn" onClick={refreshReview}>
                  <RefreshCw size={14} aria-hidden="true" />
                  Kiểm tra lại đáp án
                </button>
              </div>
            )}

            {reviewState === "error" && (
              <div className="student-result-empty">
                <p role="alert" className="student-result-error">Không thể kiểm tra đáp án lúc này. Vui lòng thử lại.</p>
                <button type="button" className="student-result-ghost-btn" onClick={refreshReview}>
                  <RefreshCw size={14} aria-hidden="true" />
                  Kiểm tra lại đáp án
                </button>
              </div>
            )}

            {reviewState === "available" && review && (
              <>
                <div className="student-result-review-head">
                  <h2>Đáp án từng câu</h2>
                  <div className="student-result-segmented" role="group" aria-label="Lọc đáp án">
                    <button type="button" aria-pressed={!onlyWrong} onClick={() => setOnlyWrong(false)}>
                      Tất cả <span className="student-result-count">{review.questions.length}</span>
                    </button>
                    <button type="button" aria-pressed={onlyWrong} onClick={() => setOnlyWrong(true)}>
                      Sai <span className="student-result-count">{wrongCount}</span>
                    </button>
                  </div>
                </div>

                {review.questions.length === 0 ? (
                  <div className="student-result-empty"><p>Chưa có câu hỏi để xem lại.</p></div>
                ) : visibleQuestions.length === 0 ? (
                  <div className="student-result-empty"><p>Không có câu sai.</p></div>
                ) : (
                  <div className="student-result-table-wrap">
                    <table className="student-result-table">
                      <thead>
                        <tr>
                          <th scope="col">Câu</th>
                          <th scope="col">Bạn trả lời</th>
                          <th scope="col">Đáp án đúng</th>
                          <th scope="col" className="student-result-col-result">Kết quả</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleQuestions.map((question) => (
                          <tr key={question.questionId}>
                            <th scope="row" className="student-result-col-number">Câu {question.number}</th>
                            <td className="student-result-col-answer">
                              {question.studentAnswerLabel === null
                                ? <span className="student-result-blank">Bỏ trống</span>
                                : question.studentAnswerLabel}
                            </td>
                            <td className="student-result-col-correct">
                              {question.correctAnswerLabels.join(" / ")}
                            </td>
                            <td className="student-result-col-result">
                              {question.correct ? (
                                <span className="student-result-badge student-result-badge--success">
                                  <Check size={13} aria-hidden="true" />
                                  Đúng
                                </span>
                              ) : (
                                <span className="student-result-badge student-result-badge--error">
                                  <X size={13} aria-hidden="true" />
                                  Sai
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="student-result-review-foot">
                  <button type="button" className="student-result-ghost-btn" onClick={refreshReview}>
                    <RefreshCw size={14} aria-hidden="true" />
                    Kiểm tra lại đáp án
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {data?.skill === "WRITING" && data.status === "SUBMITTED" && (
        <section className="student-result-card student-result-writing-pending">
          <h2>Bài Writing đang chờ chấm</h2>
          <p>Giáo viên chưa công bố kết quả.</p>
        </section>
      )}

      {data?.skill === "WRITING" && data.status === "GRADED" && (
        <section className="student-result-card student-result-writing" data-hero="">
          <div className="student-result-band-row">
            <div>
              <h2 className="student-result-label">Band Writing</h2>
              <strong className="student-result-band">{data.band.toFixed(1)}</strong>
            </div>
            {data.targetBand != null && data.band >= data.targetBand && (
              <span className="student-result-badge student-result-badge--vivid">
                <Trophy size={13} aria-hidden="true" />
                Đạt mục tiêu
              </span>
            )}
          </div>
          <div className="student-result-criteria">
            {data.publishedCriteria.map((item) => (
              <article key={item.criterion}>
                <div className="student-result-criterion-head">
                  <h3>{item.criterion} — {names[item.criterion]}</h3>
                  <strong>{item.score.toFixed(1)}</strong>
                </div>
                <p>{item.comment || "Chưa có nhận xét."}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
