/**
 * DTO soạn đề theo API contract v1.1.1 §6 (TeacherExam, SaveExamDraftInput, ExamSummary).
 * Khớp với backend/src/modules/exam/exam.schema.ts và exam.mapper.ts; Matching Headings (FR-EXM-06) chưa bật.
 */
export type Skill = "READING" | "WRITING";
export type ExamStatus = "DRAFT" | "PUBLISHED";
export type QuestionType = "MULTIPLE_CHOICE" | "TRUE_FALSE_NOT_GIVEN" | "GAP_FILL";
export type TruthVariant = "TFNG" | "YNNG";
export type TruthValue = "TRUE" | "FALSE" | "YES" | "NO" | "NOT_GIVEN";

export interface ExamSummary {
  examId: string;
  title: string;
  skill: Skill;
  status: ExamStatus;
  contentLocked: boolean;
}

export interface ChoiceOption {
  id: string;
  text: string;
}

interface QuestionBase {
  id: string;
  content: string;
  /** Chỉ có trong phản hồi của server; không gửi lên API-21. */
  number?: number;
}

export interface MultipleChoiceQuestion extends QuestionBase {
  type: "MULTIPLE_CHOICE";
  options: ChoiceOption[] | null;
  correctOptionId: string | null;
}

export interface TruthQuestion extends QuestionBase {
  type: "TRUE_FALSE_NOT_GIVEN";
  variant: TruthVariant | null;
  correctValue: TruthValue | null;
}

export interface GapFillQuestion extends QuestionBase {
  type: "GAP_FILL";
  wordLimit: number | null;
  acceptedAnswers: string[];
}

export type Question = MultipleChoiceQuestion | TruthQuestion | GapFillQuestion;

export interface QuestionGroup {
  id: string;
  instructions: string;
  questions: Question[];
  /** Nội dung chung có chỗ trống {{q:<id>}}; giao diện chưa soạn nhưng giữ nguyên khi lưu. */
  sharedContent?: string;
}

export interface Passage {
  id: string;
  title: string;
  content: string;
  groups: QuestionGroup[];
}

export interface TeacherReadingExam extends ExamSummary {
  skill: "READING";
  passages: Passage[];
}

export interface TeacherWritingExam extends ExamSummary {
  skill: "WRITING";
  prompt: string;
  minWords: number;
}

export type TeacherExam = TeacherReadingExam | TeacherWritingExam;

export interface CreateExamInput {
  title: string;
  skill: Skill;
}

export interface SaveReadingDraft {
  passages: Passage[];
}

export interface SaveWritingDraft {
  prompt: string;
  /** Bỏ trống thì server gán 250 (FR-EXM-03). */
  minWords?: number;
}

export type SaveExamDraftInput = SaveReadingDraft | SaveWritingDraft;
