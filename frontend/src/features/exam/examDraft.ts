import type {
  ChoiceOption,
  Passage,
  Question,
  QuestionGroup,
  QuestionType,
  SaveReadingDraft,
  TruthValue,
  TruthVariant,
} from "./exam.types.ts";

/** Hàm thuần cho trình soạn đề (FR-EXM-01..05, BR-EXM-02/03). Không gọi API, không giữ state. */

export const MAX_PASSAGES = 3;
export const DEFAULT_MIN_WORDS = 250; // FR-EXM-03, BR-EXM-05
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 6;
export const OPTION_LABELS = "ABCDEF";

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  MULTIPLE_CHOICE: "Multiple Choice",
  TRUE_FALSE_NOT_GIVEN: "True/False/Not Given",
  GAP_FILL: "Điền từ",
};

export const TRUTH_VALUES: Record<TruthVariant, TruthValue[]> = {
  TFNG: ["TRUE", "FALSE", "NOT_GIVEN"],
  YNNG: ["YES", "NO", "NOT_GIVEN"],
};

/** UUID ổn định do client sinh cho node mới (API-21). */
export const newId = (): string => crypto.randomUUID();

const emptyOption = (): ChoiceOption => ({ id: newId(), text: "" });

export function emptyQuestion(type: QuestionType, id: string = newId()): Question {
  switch (type) {
    case "MULTIPLE_CHOICE":
      return { id, type, content: "", options: [emptyOption(), emptyOption()], correctOptionId: null };
    case "TRUE_FALSE_NOT_GIVEN":
      return { id, type, content: "", variant: "TFNG", correctValue: null };
    case "GAP_FILL":
      return { id, type, content: "", wordLimit: null, acceptedAnswers: [] };
  }
}

/** Câu mới lấy dạng của câu liền trước; TFNG giữ luôn biến thể (BR-EXM-03). */
// AC: AC2-US-EXM-02
export function questionAfter(previous: Question | undefined): Question {
  const question = emptyQuestion(previous?.type ?? "MULTIPLE_CHOICE");
  if (previous?.type === "TRUE_FALSE_NOT_GIVEN" && question.type === "TRUE_FALSE_NOT_GIVEN") {
    question.variant = previous.variant ?? "TFNG";
  }
  return question;
}

export const emptyGroup = (): QuestionGroup => ({ id: newId(), instructions: "", questions: [emptyQuestion("MULTIPLE_CHOICE")] });

export const emptyPassage = (): Passage => ({ id: newId(), title: "", content: "", groups: [emptyGroup()] });

/** Câu đã có dữ liệu thì đổi dạng phải hỏi xác nhận (BR-EXM-03, UC-04 luồng 4a). */
// AC: AC2-US-EXM-02
export function hasData(question: Question): boolean {
  if (question.content.trim() !== "") return true;
  switch (question.type) {
    case "MULTIPLE_CHOICE":
      return question.correctOptionId !== null || (question.options ?? []).some((o) => o.text.trim() !== "");
    case "TRUE_FALSE_NOT_GIVEN":
      return question.correctValue !== null;
    case "GAP_FILL":
      return question.wordLimit !== null || question.acceptedAnswers.length > 0;
  }
}

/** Đổi dạng câu: giữ id, xóa các trường của dạng cũ. */
export function changeType(question: Question, type: QuestionType): Question {
  return question.type === type ? question : emptyQuestion(type, question.id);
}

const VARIANT_SWAP: Partial<Record<TruthValue, TruthValue>> = { TRUE: "YES", FALSE: "NO", YES: "TRUE", NO: "FALSE" };

/** Đổi TFNG ↔ YNNG và đổi đáp án tương ứng, để đáp án luôn thuộc biến thể (tránh INVALID_DRAFT). */
export function changeVariant(question: Question, variant: TruthVariant): Question {
  if (question.type !== "TRUE_FALSE_NOT_GIVEN" || question.variant === variant) return question;
  const value = question.correctValue;
  const mapped = value === null || TRUTH_VALUES[variant].includes(value) ? value : (VARIANT_SWAP[value] ?? null);
  return { ...question, variant, correctValue: mapped };
}

export function move<T>(items: T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function duplicateQuestion(question: Question): Question {
  if (question.type !== "MULTIPLE_CHOICE" || question.options === null) {
    return { ...question, id: newId(), number: undefined, ...(question.type === "GAP_FILL" ? { acceptedAnswers: [...question.acceptedAnswers] } : {}) };
  }
  const options = question.options.map((o) => ({ ...o, id: newId() }));
  const correctIndex = question.options.findIndex((o) => o.id === question.correctOptionId);
  return { ...question, id: newId(), number: undefined, options, correctOptionId: correctIndex >= 0 ? options[correctIndex].id : null };
}

/** Số câu liên tục toàn đề theo thứ tự hiện tại (FR-EXM-05, BR-EXM-02). */
// AC: AC1-US-EXM-03
export function questionNumbers(passages: Passage[]): Map<string, number> {
  const numbers = new Map<string, number>();
  for (const passage of passages) {
    for (const group of passage.groups) {
      for (const question of group.questions) numbers.set(question.id, numbers.size + 1);
    }
  }
  return numbers;
}

export function countQuestions(passages: Passage[]): number {
  return passages.reduce((sum, p) => sum + p.groups.reduce((n, g) => n + g.questions.length, 0), 0);
}

function withoutNumber(question: Question): Question {
  const copy = { ...question };
  delete copy.number;
  return copy;
}

/** Body API-21: bỏ `number` (server tự đánh số), giữ sharedContent nếu có. */
export function toReadingDraft(passages: Passage[]): SaveReadingDraft {
  return {
    passages: passages.map((p) => ({
      id: p.id,
      title: p.title,
      content: p.content,
      groups: p.groups.map((g) => ({
        id: g.id,
        instructions: g.instructions,
        questions: g.questions.map(withoutNumber),
        ...(g.sharedContent !== undefined ? { sharedContent: g.sharedContent } : {}),
      })),
    })),
  };
}

export const questionAnchor = (id: string) => `exam-q-${id}`;
export const nodeAnchor = (id: string) => `exam-node-${id}`;

/** Lỗi gắn vào node của cây đề: key là id passage/nhóm/câu, hoặc "exam" cho lỗi cấp đề. */
export type IssueMap = Record<string, string[]>;

const pointer = (path: string) => path.replace(/^\//, "").split("/").filter(Boolean);

/**
 * Đổi details[].path (JSON Pointer trên TeacherExam, API-21/22) thành id node gần nhất.
 * Thứ tự key giữ theo thứ tự lỗi, nên key đầu tiên là câu lỗi đầu tiên để cuộn tới.
 */
// AC: AC1-US-EXM-05
export function issuesFromDetails(passages: Passage[], details: Record<string, string>): IssueMap {
  const issues: IssueMap = {};
  const add = (id: string, message: string) => {
    issues[id] = [...(issues[id] ?? []), message];
  };
  for (const [path, message] of Object.entries(details)) {
    const [root, pi, groupsKey, gi, questionsKey, qi] = pointer(path);
    const passage = root === "passages" && pi !== undefined ? passages[Number(pi)] : undefined;
    const group = passage && groupsKey === "groups" && gi !== undefined ? passage.groups[Number(gi)] : undefined;
    const question = group && questionsKey === "questions" && qi !== undefined ? group.questions[Number(qi)] : undefined;
    add(question?.id ?? group?.id ?? passage?.id ?? "exam", message);
  }
  return issues;
}

/** Id câu lỗi đầu tiên (hoặc node lỗi đầu tiên) để banner "Tới câu N" và cuộn tới. */
export function firstIssueId(issues: IssueMap): string | null {
  return Object.keys(issues).find((id) => id !== "exam") ?? null;
}

/** Kiểm tra số từ như backend (exam.publish.ts countWords). */
export const countWords = (value: string) => {
  const trimmed = value.trim();
  return trimmed === "" ? 0 : trimmed.split(/\s+/).length;
};
