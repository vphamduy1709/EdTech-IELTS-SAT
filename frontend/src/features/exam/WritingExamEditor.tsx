import { DEFAULT_MIN_WORDS } from "./examDraft.ts";

export interface WritingDraftState {
  prompt: string;
  /** Chuỗi rỗng: không gửi minWords, server gán 250 (FR-EXM-03). */
  minWords: string;
}

interface Props {
  value: WritingDraftState;
  locked: boolean;
  promptIssue?: string;
  minWordsIssue?: string;
  onChange: (value: WritingDraftState) => void;
}

/** Đề Writing Task 2: đề bài + số từ tối thiểu, kèm khung "Học sinh sẽ thấy" (BR-EXM-05). */
// AC: AC1-US-EXM-04
export function WritingExamEditor({ value, locked, promptIssue, minWordsIssue, onChange }: Props) {
  const minWords = Number.parseInt(value.minWords, 10);
  const shownMin = Number.isInteger(minWords) && minWords > 0 ? minWords : DEFAULT_MIN_WORDS;
  return (
    <div className="exam-writing-grid">
      <div className="exam-card exam-card-body">
        <div className="exam-field">
          <label htmlFor="writing-prompt">Đề bài</label>
          <textarea id="writing-prompt" className="exam-textarea" rows={10} value={value.prompt} disabled={locked}
            placeholder="Dán đề Writing Task 2" aria-invalid={promptIssue ? true : undefined}
            aria-describedby="writing-prompt-hint"
            onChange={(e) => onChange({ ...value, prompt: e.target.value })} />
          <span id="writing-prompt-hint" className="exam-hint">Giữ nguyên xuống dòng như khi dán vào.</span>
          {promptIssue && <span className="exam-error" role="alert">{promptIssue}</span>}
        </div>
        <div className="exam-field">
          <label htmlFor="writing-min-words">Số từ tối thiểu</label>
          <div className="exam-row">
            <input id="writing-min-words" className="exam-input" style={{ width: "7rem" }} type="number" min={1} inputMode="numeric"
              value={value.minWords} disabled={locked} placeholder={String(DEFAULT_MIN_WORDS)}
              aria-invalid={minWordsIssue ? true : undefined}
              onChange={(e) => onChange({ ...value, minWords: e.target.value })} />
            <span className="exam-sub">từ</span>
          </div>
          <span className="exam-hint">Bỏ trống thì mặc định 250. Bộ đếm từ trong phòng thi so với số này.</span>
          {minWordsIssue && <span className="exam-error" role="alert">{minWordsIssue}</span>}
        </div>
      </div>
      <section aria-label="Học sinh sẽ thấy" style={{ display: "grid", gap: "0.5rem" }}>
        <p className="exam-hint" style={{ textTransform: "uppercase" }}>Học sinh sẽ thấy</p>
        <div className="exam-card exam-card-body" style={{ fontSize: "0.875rem" }}>
          <p style={{ fontWeight: 600 }}>Writing Task 2</p>
          <p className="exam-sub">Write at least {shownMin} words.</p>
          <div className="exam-preview-prompt" style={value.prompt.trim() ? undefined : { fontStyle: "italic", color: "var(--muted)" }}>
            {value.prompt.trim() ? value.prompt : "Đề bài sẽ hiện ở đây."}
          </div>
        </div>
      </section>
    </div>
  );
}
