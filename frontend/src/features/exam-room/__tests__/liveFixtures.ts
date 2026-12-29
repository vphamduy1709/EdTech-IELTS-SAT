// Server giả cho test phòng thi thật (T-028): trả lời API-28..31 đúng hình dạng của API contract v1.1.1
// qua `fetch` giả. Chỉ dùng trong test.
import type { AttemptSession, SafeExamDto, StudentResult, SubmitInput } from "../live/attempt.api.ts";
import type { AnswerChange, AnswerSnapshot, SyncInput } from "../storage/syncTypes.ts";

export const ASSIGNMENT_ID = "a0000000-0000-4000-8000-000000000001";
export const ATTEMPT_ID = "b0000000-0000-4000-8000-000000000002";
export const Q_MCQ = "c0000000-0000-4000-8000-000000000001";
export const Q_TFNG = "c0000000-0000-4000-8000-000000000002";
export const Q_GAP = "c0000000-0000-4000-8000-000000000003";
export const ESSAY_ID = "c0000000-0000-4000-8000-000000000009";
export const OPTION_B = "d0000000-0000-4000-8000-00000000000b";

export const readingExamDto: SafeExamDto = {
  examId: "e0000000-0000-4000-8000-000000000001",
  title: "Reading Mock 01",
  skill: "READING",
  passages: [{
    id: "p1",
    title: "Rooftop farming",
    content: "First paragraph about farms.\n\nSecond paragraph about water.",
    groups: [
      {
        id: "g1",
        instructions: "Choose the correct letter, A, B or C.",
        questions: [{
          id: Q_MCQ, number: 1, type: "MULTIPLE_CHOICE", content: "Why was the farm started?",
          options: [
            { id: "d0000000-0000-4000-8000-00000000000a", text: "For decoration" },
            { id: OPTION_B, text: "To improve access to fresh food" },
            { id: "d0000000-0000-4000-8000-00000000000c", text: "To build a station" },
          ],
        }],
      },
      {
        id: "g2",
        instructions: "Choose TRUE, FALSE or NOT GIVEN.",
        questions: [
          { id: Q_TFNG, number: 2, type: "TRUE_FALSE_NOT_GIVEN", content: "Soil was used.", variant: "TFNG" },
          { id: Q_GAP, number: 3, type: "GAP_FILL", content: "The farm used ___ irrigation.", wordLimit: 1 },
        ],
      },
    ],
  }],
};

export const writingExamDto: SafeExamDto = {
  examId: "e0000000-0000-4000-8000-000000000002",
  title: "Writing Task 2",
  skill: "WRITING",
  prompt: "Some people think universities should teach practical skills.\n\nDiscuss both views and give your own opinion.",
  minWords: 250,
  essayQuestionId: ESSAY_ID,
};

const readingResult: StudentResult = { attemptId: ATTEMPT_ID, skill: "READING", status: "GRADED", rawCorrect: 1, totalQuestions: 3, band: 2.5 };

interface StoredAnswer {
  value: string | null;
  markedForReview: boolean;
  clientSeq: number;
}

type Failure = { status: number; code: string } | "network";

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });

export class FakeAttemptServer {
  /** Giờ server (cố ý lệch xa giờ máy để chứng minh đồng hồ không dựa vào giờ máy). */
  now = Date.parse("2030-01-01T08:00:00.000Z");
  startedAt = this.now;
  endsAt = this.now + 40 * 60_000;
  exam: SafeExamDto = readingExamDto;
  answers = new Map<string, StoredAnswer>();
  status: "IN_PROGRESS" | "SUBMITTED" = "IN_PROGRESS";
  online = true;
  /** Lỗi trả cho lần gọi kế tiếp của từng API. */
  failNext: Partial<Record<"start" | "sync" | "submit" | "status", Failure>> = {};
  startCalls = 0;
  syncCalls: SyncInput[] = [];
  submitCalls: SubmitInput[] = [];
  private anchors = 0;

  timing() {
    const canEdit = this.status === "IN_PROGRESS" && this.now < this.endsAt;
    this.anchors += 1;
    return {
      attemptId: ATTEMPT_ID,
      startedAt: new Date(this.startedAt).toISOString(),
      endsAt: new Date(this.endsAt).toISOString(),
      serverNow: new Date(this.now).toISOString(),
      closeAt: new Date(this.endsAt + 30_000).toISOString(),
      anchorToken: canEdit ? `anchor-${this.anchors}` : null,
    };
  }

  snapshots(): AnswerSnapshot[] {
    return [...this.answers].map(([questionId, row]) => ({
      questionId,
      value: row.value,
      markedForReview: row.markedForReview,
      clientTs: new Date(this.now).toISOString(),
      clientSeq: row.clientSeq,
      serverUpdatedAt: new Date(this.now).toISOString(),
    }));
  }

  private apply(changes: AnswerChange[]) {
    return changes.map((change) => {
      const row = "essay" in change
        ? { value: change.essay, markedForReview: false, clientSeq: change.clientSeq }
        : { value: change.value, markedForReview: change.markedForReview, clientSeq: change.clientSeq };
      this.answers.set(change.questionId, row);
      return {
        clientId: change.clientId,
        clientSeq: change.clientSeq,
        questionId: change.questionId,
        status: "APPLIED" as const,
        code: null,
        canonical: this.snapshots().find((s) => s.questionId === change.questionId) ?? null,
      };
    });
  }

  private failure(api: keyof FakeAttemptServer["failNext"]): Response | "network" | null {
    const failure = this.failNext[api];
    if (!failure) return null;
    delete this.failNext[api];
    if (failure === "network") return "network";
    return json({ error: { code: failure.code, message: failure.code } }, failure.status);
  }

  fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input), "http://localhost");
    const path = url.pathname;
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (path === "/api/v1/auth/logout") return new Response(null, { status: 204 });
    if (!this.online) throw new TypeError("Failed to fetch");
    const route = path.endsWith("/attempts") ? "start" : path.endsWith("/sync") ? "sync" : path.endsWith("/submit") ? "submit" : path.endsWith("/status") ? "status" : null;
    if (!route) throw new Error(`Unexpected request ${path}`);
    const failed = this.failure(route);
    if (failed === "network") throw new TypeError("Failed to fetch");
    if (failed) return failed;

    if (route === "start") {
      this.startCalls += 1;
      const session: AttemptSession = {
        ...this.timing(),
        resumed: this.startCalls > 1,
        candidateName: "Nguyễn Thị Thảo",
        exam: this.exam,
        answers: this.snapshots(),
      };
      return json({ data: session }, this.startCalls > 1 ? 200 : 201);
    }
    if (route === "sync") {
      if (this.status === "SUBMITTED") return json({ error: { code: "ATTEMPT_CLOSED", message: "closed" } }, 409);
      this.syncCalls.push(body as SyncInput);
      return json({ data: { ...this.timing(), outcomes: this.apply((body as SyncInput).changes) } });
    }
    if (route === "submit") {
      if (this.status === "SUBMITTED") return json({ error: { code: "ATTEMPT_CLOSED", message: "closed" } }, 409);
      const input = body as SubmitInput;
      this.submitCalls.push(input);
      const outcomes = this.apply(input.changes);
      this.status = "SUBMITTED";
      return json({
        data: {
          attemptId: ATTEMPT_ID,
          submittedAt: new Date(this.now).toISOString(),
          submissionType: input.submissionType,
          submitSource: input.submissionType === "AUTO" ? "CLIENT_TIMEOUT" : "MANUAL",
          result: readingResult,
          outcomes,
        },
      });
    }
    const open = this.status === "IN_PROGRESS";
    return json({
      data: {
        ...this.timing(),
        status: this.status,
        resultStatus: open ? "PENDING" : "GRADED",
        submittedAt: open ? null : new Date(this.now).toISOString(),
        submissionType: open ? null : "MANUAL",
        submitSource: open ? null : "MANUAL",
        canEdit: open && this.now < this.endsAt,
        answers: open ? this.snapshots() : [],
        ...(open ? {} : { result: readingResult }),
      },
    });
  };
}
