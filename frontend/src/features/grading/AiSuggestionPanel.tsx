import { z } from "zod";
import { Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ApiError, apiFetch } from "../../lib/api-client.ts";
import { useIdempotencyKey, withKey } from "../../lib/useIdempotencyKey.ts";
import { message } from "./writing.api.ts";

const suggestionSchema = z.object({
  scores: z.array(z.object({
    criterion: z.enum(["TR", "CC", "LR", "GRA"]),
    score: z.number().min(0).max(9).multipleOf(0.5),
    comment: z.string(),
  })).length(4).refine(rows => new Set(rows.map(row => row.criterion)).size === 4),
  issues: z.array(z.object({
    type: z.enum(["GRAMMAR", "VOCABULARY"]),
    quote: z.string(),
    explanation: z.string(),
  })),
});
type Suggestion = z.infer<typeof suggestionSchema>;

interface Job {
  jobId: string;
  status: "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED";
  suggestion?: unknown;
  errorCode?: string;
}
type State = { kind: "idle" | "pending" | "disabled" }
  | { kind: "error"; reason: string }
  | { kind: "ready"; result: Suggestion };

interface Props {
  attemptId: string;
  locked: boolean;
  canFill: boolean;
  apply: (scores: Suggestion["scores"]) => void;
}

// AC: AC1-US-GRD-05, AC2-US-GRD-05
export function AiSuggestionPanel({ attemptId, locked, canFill, apply }: Props) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const keys = useIdempotencyKey();
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), [attemptId]);

  async function request() {
    if (controller.current || locked) return;
    controller.current = new AbortController();
    const { signal } = controller.current;
    setState({ kind: "pending" });
    try {
      const ack = await withKey(keys, operationKey =>
        apiFetch<Job>(`/attempts/${encodeURIComponent(attemptId)}/ai-suggestions`, {
          method: "POST", body: { operationKey }, signal,
        }));
      if (!ack?.jobId) throw new Error("Missing AI acknowledgement");

      // API-37 returns only an acknowledgement, even for a cached success.
      let job = ack;
      while (!signal.aborted && (job.status === "PENDING" || job.status === "RUNNING"
        || (job === ack && job.status === "SUCCEEDED"))) {
        if (job.status !== "SUCCEEDED") await waitForPoll(signal);
        signal.throwIfAborted();
        const next = await apiFetch<Job>(`/ai-suggestions/${encodeURIComponent(ack.jobId)}`, { signal });
        if (next?.jobId !== ack.jobId) throw new Error("Invalid AI job");
        job = next;
      }
      if (signal.aborted) return;
      const result = suggestionSchema.safeParse(job.suggestion);
      if (job.status === "SUCCEEDED" && result.success) {
        setState({ kind: "ready", result: result.data });
      } else {
        setState({ kind: "error", reason: job.errorCode === "AI_TIMEOUT"
          ? "Đã quá thời gian xử lý." : "Không có kết quả hợp lệ." });
      }
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof ApiError && error.code === "FEATURE_DISABLED") {
        setState({ kind: "disabled" });
      } else {
        setState({ kind: "error", reason: message(error) });
      }
    } finally {
      controller.current = null;
    }
  }

  return <>
    <div className="rubric-title">
      <h2>Chấm theo 4 tiêu chí</h2>
      {state.kind !== "disabled" && state.kind !== "ready" &&
        <button disabled={locked || state.kind === "pending"} onClick={request}>
          <Sparkles size={16} aria-hidden /> Gợi ý AI
        </button>}
    </div>
    {state.kind === "pending" && <p className="ai-note" role="status">Đang xử lý gợi ý AI… Bạn vẫn có thể chấm bài.</p>}
    {state.kind === "disabled" && <p className="ai-note" role="alert">Gợi ý AI đang tắt.</p>}
    {state.kind === "error" && <p className="ai-note" role="alert">Gợi ý AI thất bại. {state.reason}</p>}
    {state.kind === "ready" && <details open className="ai-note">
      <summary>Gợi ý AI · Chỉ để tham khảo</summary>
      {state.result.scores.map(row => <p key={row.criterion}>
        <b>{row.criterion} {row.score.toFixed(1)}</b> {row.comment}
      </p>)}
      {state.result.issues.map((issue, i) => <p key={i}>
        {issue.type === "GRAMMAR" ? "Ngữ pháp" : "Từ vựng"} · <q>{issue.quote}</q> — {issue.explanation}
      </p>)}
      <button disabled={locked || !canFill} onClick={() => apply(state.result.scores)}>Điền ô trống</button>
      <small> Giữ nguyên điểm và nhận xét đã nhập. Bạn có thể sửa trước khi lưu.</small>
    </details>}
  </>;
}


// API-38: poll every two seconds. The server determines expiry and retries.
function waitForPoll(signal: AbortSignal) {
  return new Promise<void>(resolve => {
    function done() {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    }
    const timer = window.setTimeout(done, 2000);
    signal.addEventListener("abort", done);
  });
}
