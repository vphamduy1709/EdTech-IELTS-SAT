import { useState } from "react";
import type { GapFillQuestion, MultipleChoiceQuestion, Question, TruthQuestion } from "./exam.types.ts";
import { MAX_OPTIONS, MIN_OPTIONS, OPTION_LABELS, TRUTH_VALUES, changeVariant, newId } from "./examDraft.ts";

interface Props {
  question: Question;
  number: number;
  locked: boolean;
  invalid: boolean;
  onChange: (question: Question) => void;
}

const TRUTH_LABELS = { TRUE: "TRUE", FALSE: "FALSE", YES: "YES", NO: "NO", NOT_GIVEN: "NOT GIVEN" } as const;

/** Form nhập theo dạng câu (FR-EXM-02, UC-04 bước 4). */
// AC: AC1-US-EXM-02
export function QuestionTypeEditor(props: Props) {
  switch (props.question.type) {
    case "MULTIPLE_CHOICE":
      return <MultipleChoiceForm {...props} question={props.question} />;
    case "TRUE_FALSE_NOT_GIVEN":
      return <TruthForm {...props} question={props.question} />;
    case "GAP_FILL":
      return <GapFillForm {...props} question={props.question} />;
  }
}

function MultipleChoiceForm({ question, number, locked, invalid, onChange }: Props & { question: MultipleChoiceQuestion }) {
  const options = question.options ?? [];
  const setOptions = (next: MultipleChoiceQuestion["options"]) => {
    const correct = next?.some((o) => o.id === question.correctOptionId) ? question.correctOptionId : null;
    onChange({ ...question, options: next, correctOptionId: correct });
  };
  return (
    <>
      <div className="exam-field">
        <label htmlFor={`${question.id}-content`}>Câu hỏi</label>
        <input id={`${question.id}-content`} className="exam-input" value={question.content} disabled={locked}
          aria-invalid={invalid && question.content.trim() === "" ? true : undefined}
          onChange={(e) => onChange({ ...question, content: e.target.value })} />
      </div>
      <fieldset className="exam-field" style={{ border: 0, margin: 0, padding: 0 }}>
        <legend className="exam-label">Lựa chọn <span className="exam-hint">· 2–6 lựa chọn, chọn 1 đáp án đúng</span></legend>
        {options.map((option, index) => {
          const letter = OPTION_LABELS[index];
          return (
            <div key={option.id} className="exam-option">
              <input type="radio" name={`${question.id}-correct`} checked={question.correctOptionId === option.id} disabled={locked}
                aria-label={`Câu ${number}: đáp án đúng là ${letter}`}
                onChange={() => onChange({ ...question, correctOptionId: option.id })} />
              <span className="exam-option-letter" aria-hidden="true">{letter}</span>
              <input className="exam-input" value={option.text} disabled={locked} aria-label={`Câu ${number}: lựa chọn ${letter}`}
                onChange={(e) => setOptions(options.map((o) => (o.id === option.id ? { ...o, text: e.target.value } : o)))} />
              {!locked && (
                <button type="button" className="exam-btn exam-btn-ghost exam-btn-sm" disabled={options.length <= MIN_OPTIONS}
                  aria-label={`Câu ${number}: xóa lựa chọn ${letter}`}
                  onClick={() => setOptions(options.filter((o) => o.id !== option.id))}>✕</button>
              )}
            </div>
          );
        })}
        {!locked && (
          <div>
            <button type="button" className="exam-btn exam-btn-ghost exam-btn-sm" disabled={options.length >= MAX_OPTIONS}
              onClick={() => setOptions(options.length === 0
                ? [{ id: newId(), text: "" }, { id: newId(), text: "" }]
                : [...options, { id: newId(), text: "" }])}>
              + Thêm lựa chọn
            </button>
          </div>
        )}
      </fieldset>
    </>
  );
}

function TruthForm({ question, locked, invalid, onChange }: Props & { question: TruthQuestion }) {
  const variant = question.variant ?? "TFNG";
  return (
    <>
      <div className="exam-field">
        <label htmlFor={`${question.id}-content`}>Nhận định</label>
        <textarea id={`${question.id}-content`} className="exam-textarea" rows={2} value={question.content} disabled={locked}
          aria-invalid={invalid && question.content.trim() === "" ? true : undefined}
          onChange={(e) => onChange({ ...question, content: e.target.value })} />
      </div>
      <div className="exam-row" style={{ alignItems: "flex-end", gap: "1.25rem" }}>
        <div className="exam-field">
          <span className="exam-label" id={`${question.id}-variant`}>Biến thể</span>
          <div className="exam-segmented" role="group" aria-labelledby={`${question.id}-variant`}>
            {(["TFNG", "YNNG"] as const).map((value) => (
              <button key={value} type="button" aria-pressed={variant === value} disabled={locked}
                onClick={() => onChange(changeVariant({ ...question, variant }, value))}>
                {value === "TFNG" ? "True / False / NG" : "Yes / No / NG"}
              </button>
            ))}
          </div>
        </div>
        <div className="exam-field">
          <span className="exam-label" id={`${question.id}-answer`}>Đáp án</span>
          <div className="exam-row" role="group" aria-labelledby={`${question.id}-answer`}>
            {TRUTH_VALUES[variant].map((value) => (
              <button key={value} type="button" className="exam-author-choice" aria-pressed={question.correctValue === value} disabled={locked}
                onClick={() => onChange({ ...question, variant, correctValue: value })}>
                {TRUTH_LABELS[value]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function GapFillForm({ question, number, locked, invalid, onChange }: Props & { question: GapFillQuestion }) {
  const [draft, setDraft] = useState("");
  const addAnswer = () => {
    const value = draft.trim();
    if (!value) return;
    const exists = question.acceptedAnswers.some((a) => a.toLowerCase() === value.toLowerCase());
    if (!exists) onChange({ ...question, acceptedAnswers: [...question.acceptedAnswers, value] });
    setDraft("");
  };
  const missingAnswers = invalid && question.acceptedAnswers.length === 0;
  return (
    <>
      <div className="exam-field">
        <label htmlFor={`${question.id}-content`}>Câu có chỗ trống</label>
        <input id={`${question.id}-content`} className="exam-input" value={question.content} disabled={locked}
          aria-describedby={`${question.id}-blank-hint`}
          onChange={(e) => onChange({ ...question, content: e.target.value })} />
        <span id={`${question.id}-blank-hint`} className="exam-hint">Đánh dấu chỗ trống bằng ___ (ba dấu gạch dưới).</span>
      </div>
      <div className="exam-row" style={{ alignItems: "flex-start", gap: "1rem" }}>
        <div className="exam-field" style={{ width: "8rem" }}>
          <label htmlFor={`${question.id}-limit`}>Tối đa (từ)</label>
          <input id={`${question.id}-limit`} className="exam-input" type="number" min={1} inputMode="numeric" disabled={locked}
            value={question.wordLimit ?? ""} placeholder="2"
            onChange={(e) => {
              const value = Number.parseInt(e.target.value, 10);
              onChange({ ...question, wordLimit: Number.isInteger(value) && value >= 1 ? value : null });
            }} />
        </div>
        <div className="exam-field" style={{ flex: 1, minWidth: "16rem" }}>
          <label htmlFor={`${question.id}-answer-input`}>Cách điền được chấp nhận <span className="exam-hint">· không phân biệt hoa thường</span></label>
          <div className={`exam-chips${missingAnswers ? " is-invalid" : ""}`}>
            {question.acceptedAnswers.map((answer) => (
              <span key={answer} className="exam-chip">
                {answer}
                {!locked && (
                  <button type="button" aria-label={`Câu ${number}: xóa đáp án ${answer}`}
                    onClick={() => onChange({ ...question, acceptedAnswers: question.acceptedAnswers.filter((a) => a !== answer) })}>✕</button>
                )}
              </span>
            ))}
            {!locked && (
              <input id={`${question.id}-answer-input`} value={draft}
                placeholder={question.acceptedAnswers.length ? "Thêm cách điền khác" : "Gõ đáp án rồi nhấn Enter"}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={addAnswer}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addAnswer();
                  }
                }} />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
