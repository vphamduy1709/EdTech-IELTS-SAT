// Phòng thi thật (T-028): nối API-28..31 vào phòng thi Reading/Writing đã có (T-022) và tự lưu (T-023).
// Luồng: API-28 tạo/vào lại Attempt → khôi phục bài (bản trên máy + bản server) → tự lưu & đồng bộ nền →
// nộp bài (API-30 MANUAL) hoặc tự nộp khi đồng hồ server về 0 (API-30 AUTO, trong 30 giây ân hạn).
import { KeyRound, LogIn } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth.ts";
import type { AuthUser } from "../../auth/auth.api.ts";
import { fromSafeExam } from "../examModel.ts";
import { ReadingExamRoom } from "../ReadingExamRoom.tsx";
import { WritingExamRoom } from "../WritingExamRoom.tsx";
import { failureKindOf, SyncTransportError } from "../storage/syncTransport.ts";
import { useAutosave } from "../storage/useAutosave.ts";
import { getAttemptStatus, startAttempt, submitAttempt, type AttemptSession, type StudentResult, type SubmitResult } from "./attempt.api.ts";
import { HttpSyncTransport } from "./httpSyncTransport.ts";
import { draftsFromSnapshots, localDeadlineOf, submitSignatureOf } from "./liveSession.ts";
import "../exam-room.css";

/** Chờ thêm một chút sau khi đồng hồ về 0 rồi mới tự nộp, để chắc giờ server đã qua endsAt (API-30 từ chối AUTO trước endsAt). */
export const AUTO_SUBMIT_DELAY_MS = 1500;
export const AUTO_SUBMIT_RETRY_MS = 2000;

type Finished =
  | { kind: "submitted"; result: SubmitResult }
  | { kind: "closed"; attemptId: string }
  | { kind: "grace-expired" };

type PageState =
  | { phase: "starting" }
  | { phase: "network" }
  | { phase: "ready"; session: AttemptSession; receivedAt: number }
  | { phase: "finished"; finished: Finished; skill: "Reading" | "Writing" };

/** Lỗi khi mở bài: quay về trang "Trước khi thi" với thông báo tương ứng. */
export type StartErrorCode = "REAUTH_REQUIRED" | "ASSIGNMENT_NOT_OPEN" | "ATTEMPT_CLOSED" | "ATTEMPT_EXPIRED" | "CLASS_ARCHIVED" | "UNAVAILABLE";

// AC: AC6-US-TAKE-01
function startErrorOf(error: unknown): StartErrorCode {
  if (error instanceof SyncTransportError && error.code) {
    const known: StartErrorCode[] = ["REAUTH_REQUIRED", "ASSIGNMENT_NOT_OPEN", "ATTEMPT_CLOSED", "ATTEMPT_EXPIRED", "CLASS_ARCHIVED"];
    if ((known as string[]).includes(error.code)) return error.code as StartErrorCode;
  }
  return "UNAVAILABLE";
}

export function LiveExamRoomPage() {
  const { assignmentId = "" } = useParams();
  const { user } = useAuth();
  if (!user) return null;
  return <LiveExamRoom key={`${user.id}:${assignmentId}`} assignmentId={assignmentId} user={user} />;
}

// AC: AC6-US-TAKE-01, AC7-US-TAKE-01
function LiveExamRoom({ assignmentId, user }: { assignmentId: string; user: AuthUser }) {
  const navigate = useNavigate();
  const [state, setState] = useState<PageState>({ phase: "starting" });
  const [attempt, setAttempt] = useState(0);
  const operationKey = useRef<string | null>(null);
  const detailPath = `/student/assignments/${assignmentId}`;

  useEffect(() => {
    let cancelled = false;
    // Giữ operationKey khi chưa biết kết quả (lỗi mạng) để server nhận ra cùng một lần bấm Bắt đầu.
    operationKey.current ??= crypto.randomUUID();
    startAttempt(assignmentId, operationKey.current).then((session) => {
      operationKey.current = null;
      if (!cancelled) setState({ phase: "ready", session, receivedAt: performance.now() });
    }).catch((error: unknown) => {
      if (cancelled) return;
      const kind = failureKindOf(error);
      if (kind === "network" || kind === "retryable") {
        setState({ phase: "network" });
        return;
      }
      operationKey.current = null;
      navigate(detailPath, { replace: true, state: { startError: startErrorOf(error) } });
    });
    return () => {
      cancelled = true;
    };
  }, [assignmentId, attempt, navigate, detailPath]);

  const finish = useCallback((finished: Finished, skill: "Reading" | "Writing") => {
    setState({ phase: "finished", finished, skill });
  }, []);

  if (state.phase === "starting") {
    return (
      <main className="exam-room exam-completion" aria-busy="true">
        <p role="status">Đang mở bài làm…</p>
      </main>
    );
  }

  if (state.phase === "network") {
    return (
      <main className="exam-room exam-completion">
        <section className="exam-completion-card">
          <h1>Chưa kết nối được máy chủ</h1>
          <p>Kiểm tra kết nối mạng rồi thử lại. Nếu bạn đã làm bài trên máy này, bài vẫn được giữ trên máy.</p>
          <div className="exam-completion-actions">
            <button type="button" className="exam-button exam-button--primary" onClick={() => {
              setState({ phase: "starting" });
              setAttempt((value) => value + 1);
            }}>Thử lại</button>
            <Link className="exam-button" to={detailPath}>Quay lại</Link>
          </div>
        </section>
      </main>
    );
  }

  if (state.phase === "finished") return <LiveExamFinished finished={state.finished} skill={state.skill} detailPath={detailPath} />;

  return <LiveExamSession session={state.session} receivedAt={state.receivedAt} user={user} onFinished={finish} />;
}

// AC: AC3-US-TAKE-01
function LiveExamSession({ session, receivedAt, user, onFinished }: {
  session: AttemptSession;
  receivedAt: number;
  user: AuthUser;
  onFinished: (finished: Finished, skill: "Reading" | "Writing") => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { attemptId } = session;
  const exam = useMemo(() => fromSafeExam(session.exam), [session.exam]);
  const skill = exam.skill === "reading" ? "Reading" as const : "Writing" as const;
  const deadline = useMemo(() => localDeadlineOf(session, receivedAt), [session, receivedAt]);
  const scope = useMemo(() => ({ orgId: user.organizationId, userId: user.id, attemptId }), [user.organizationId, user.id, attemptId]);
  const transport = useMemo(() => new HttpSyncTransport(), []);
  const serverAnswers = useMemo(() => draftsFromSnapshots(exam, session.answers), [exam, session.answers]);
  const autosave = useAutosave({
    scope,
    transport,
    initialAnchor: { anchorToken: session.anchorToken, receivedAt },
    serverAnswers,
  });
  const { clear, pendingChanges } = autosave;
  const [timeUp, setTimeUp] = useState(() => session.anchorToken === null);
  const finished = useRef(false);
  const inFlight = useRef<Promise<void> | null>(null);
  const submitKey = useRef<{ key: string; signature: string } | null>(null);

  // AC: AC5-US-TAKE-07
  const finishOnce = useCallback(async (result: Finished) => {
    if (finished.current) return;
    finished.current = true;
    // Bài đã đóng trên server: bản nháp trên máy không còn dùng được (ADR D10).
    await clear().catch(() => undefined);
    onFinished(result, skill);
  }, [clear, onFinished, skill]);

  // AC: AC1-US-TAKE-07, AC2-US-TAKE-07, AC6-US-TAKE-07
  const submit = useCallback((type: "MANUAL" | "AUTO"): Promise<void> => {
    if (inFlight.current) return inFlight.current;
    const run = (async () => {
      const changes = await pendingChanges();
      const signature = submitSignatureOf(type, changes);
      if (submitKey.current?.signature !== signature) submitKey.current = { key: crypto.randomUUID(), signature };
      try {
        const result = await submitAttempt(attemptId, { operationKey: submitKey.current.key, changes, submissionType: type });
        await finishOnce({ kind: "submitted", result });
      } catch (error) {
        const kind = failureKindOf(error);
        // Server đã trả lời (không phải lỗi mạng/5xx) thì bỏ key, lần sau là một yêu cầu mới.
        if (kind !== "network" && kind !== "retryable") submitKey.current = null;
        if (kind === "closed") {
          // 409 ATTEMPT_CLOSED (đã nộp ở thiết bị khác / job đã đóng) hoặc GRACE_EXPIRED (job sẽ đóng).
          await finishOnce(error instanceof SyncTransportError && error.code === "GRACE_EXPIRED" ? { kind: "grace-expired" } : { kind: "closed", attemptId });
          return;
        }
        if (kind === "network" || kind === "retryable") {
          throw new Error("Chưa nộp được vì không kết nối được máy chủ. Bài vẫn được lưu trên máy, hãy thử lại khi có mạng.");
        }
        if (kind === "auth") throw new Error("Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại để nộp bài.");
        throw new Error(error instanceof Error && error.message ? error.message : "Chưa nộp được bài. Hãy thử lại.");
      }
    })();
    inFlight.current = run.finally(() => {
      inFlight.current = null;
    });
    return inFlight.current;
  }, [attemptId, pendingChanges, finishOnce]);

  // AC: AC6-US-TAKE-08
  // Hết giờ theo đồng hồ server: khóa bài và tự nộp bằng bản lưu cuối (FR-TAKE-09, NFR-TIME-02).
  // Thử lại tới hết 30 giây ân hạn; quá ân hạn thì job phía server đóng bài bằng bản đã đồng bộ.
  useEffect(() => {
    if (!timeUp || autosave.status !== "ready") return;
    let cancelled = false;
    let timer = 0;
    const tryAutoSubmit = async () => {
      if (cancelled || finished.current) return;
      if (performance.now() > deadline.closeAt) {
        await finishOnce({ kind: "grace-expired" });
        return;
      }
      try {
        await submit("AUTO");
      } catch {
        if (!cancelled) timer = window.setTimeout(() => void tryAutoSubmit(), AUTO_SUBMIT_RETRY_MS);
      }
    };
    timer = window.setTimeout(() => void tryAutoSubmit(), AUTO_SUBMIT_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [timeUp, autosave.status, deadline.closeAt, finishOnce, submit]);

  // AC: AC7-US-TAKE-08
  // Server báo bài đã đóng (ví dụ đã nộp ở thiết bị khác): dừng phòng thi.
  useEffect(() => {
    if (autosave.blocked === "closed") void finishOnce({ kind: "closed", attemptId });
  }, [attemptId, autosave.blocked, finishOnce]);

  const controller = useMemo(() => (timeUp ? { ...autosave, locked: true } : autosave), [autosave, timeUp]);
  const onTimeUp = useCallback(() => setTimeUp(true), []);
  const submitManual = useCallback(() => submit("MANUAL"), [submit]);

  // AC: AC3-US-AUTH-02
  const relogin = useCallback(() => {
    // Không xóa bản nháp: đăng nhập lại đúng tài khoản thì phòng thi khôi phục và đồng bộ tiếp (ADR §5).
    navigate(`/login?reauth=1&next=${encodeURIComponent(location.pathname)}`, { replace: true });
  }, [location.pathname, navigate]);

  if (autosave.status === "loading") {
    return (
      <main className="exam-room exam-completion" aria-busy="true">
        <p role="status">Đang khôi phục bài làm…</p>
      </main>
    );
  }

  let notice = null;
  if (autosave.blocked === "auth") {
    notice = (
      <div className="exam-banner exam-banner--urgent" role="alert">
        <KeyRound size={20} aria-hidden="true" />
        <p><strong>Phiên đăng nhập đã hết hạn</strong> · Bài làm vẫn được lưu trên máy này. Đăng nhập lại đúng tài khoản để đồng bộ và làm tiếp.</p>
        <button type="button" className="exam-button" onClick={relogin}><LogIn size={16} aria-hidden="true" /> Đăng nhập lại</button>
      </div>
    );
  } else if (timeUp) {
    notice = (
      <div className="exam-banner" role="status">
        <p><strong>Đã hết giờ làm bài</strong> · Đang nộp bài bằng bản lưu cuối cùng…</p>
      </div>
    );
  }

  const live = { submit: submitManual, endsAt: deadline.endsAt, onTimeUp, notice };
  const candidateName = session.candidateName || user.fullName;
  return exam.skill === "reading"
    ? <ReadingExamRoom candidateName={candidateName} autosave={controller} exam={exam} durationSeconds={deadline.durationSeconds} live={live} />
    : <WritingExamRoom candidateName={candidateName} autosave={controller} exam={exam} durationSeconds={deadline.durationSeconds} live={live} />;
}

const timeFormat = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" });

// AC: AC5-US-TAKE-07, AC6-US-TAKE-08, AC7-US-TAKE-08
function LiveExamFinished({ finished, skill, detailPath }: { finished: Finished; skill: "Reading" | "Writing"; detailPath: string }) {
  const closedAttemptId = finished.kind === "closed" ? finished.attemptId : null;
  const [closedResult, setClosedResult] = useState<StudentResult | null>(null);

  // Bài đã đóng mà máy này không có phản hồi nộp (rớt mạng lúc nộp, nộp ở thiết bị khác): hỏi API-31 để lấy điểm.
  // Bài chưa được server đóng (quá ân hạn, job chưa chạy) thì chưa có kết quả; lỗi thì giữ màn hình không điểm.
  useEffect(() => {
    if (closedAttemptId === null) return;
    let cancelled = false;
    getAttemptStatus(closedAttemptId).then((view) => {
      if (!cancelled && view.status === "SUBMITTED" && view.result) setClosedResult(view.result);
    }).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [closedAttemptId]);

  const result = finished.kind === "submitted" ? finished.result.result : closedResult;
  let title = "Đã nộp bài";
  let body = `Bài ${skill} đã được ghi nhận.`;
  if (finished.kind === "submitted") {
    const at = timeFormat.format(new Date(finished.result.submittedAt));
    body = finished.result.submissionType === "AUTO"
      ? `Hết giờ, bài ${skill} đã được tự nộp lúc ${at} bằng bản lưu cuối cùng.`
      : `Bài ${skill} đã được ghi nhận lúc ${at}.`;
  } else if (finished.kind === "closed") {
    title = "Bài làm đã đóng";
    body = "Bài làm này đã được nộp hoặc đã hết giờ trên hệ thống, nên không sửa được nữa.";
  } else {
    title = "Đã hết giờ làm bài";
    body = "Hệ thống tự nộp bài bằng bản đã đồng bộ cuối cùng trước giờ kết thúc. Các thay đổi chưa đồng bộ kịp sẽ không được tính.";
  }
  return (
    <main className="exam-room exam-completion">
      <section className="exam-completion-card">
        <h1>{title}</h1>
        <p>{body}</p>
        {result?.skill === "READING" && (
          <p>Band Reading <strong>{result.band.toFixed(1)}</strong> · Câu đúng {result.rawCorrect} / {result.totalQuestions}</p>
        )}
        <div className="exam-completion-actions">
          {result && (
            <Link className="exam-button exam-button--primary" to={`/student/attempts/${result.attemptId}/result`}>Xem kết quả</Link>
          )}
          <Link className={`exam-button${result ? "" : " exam-button--primary"}`} to={detailPath}>Xem bài được giao</Link>
          <Link className="exam-button" to="/student">Về trang chủ</Link>
        </div>
      </section>
    </main>
  );
}
