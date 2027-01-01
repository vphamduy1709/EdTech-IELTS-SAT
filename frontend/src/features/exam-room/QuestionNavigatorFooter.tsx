import { ArrowLeft, ArrowRight } from "lucide-react";

interface QuestionNavigatorFooterProps {
  numbers: readonly number[];
  answeredQuestions: ReadonlySet<number>;
  flags: ReadonlySet<number>;
  active: number;
  total: number;
  previous?: number;
  next?: number;
  onNavigate: (number: number) => void;
}

// AC: AC1-US-TAKE-02, AC2-US-TAKE-02
export function QuestionNavigatorFooter({ numbers, answeredQuestions, flags, active, total, previous, next, onNavigate }: QuestionNavigatorFooterProps) {
  return (
    <nav className="exam-footer" aria-label="Điều hướng câu hỏi">
      <div className="exam-nav-buttons">
        {numbers.map((number) => {
          const answered = answeredQuestions.has(number);
          const flagged = flags.has(number);
          const status = answered ? "đã trả lời" : "chưa trả lời";
          return (
            <button
              type="button"
              key={number}
              className={`exam-question-link${answered ? " exam-question-link--answered" : ""}`}
              aria-current={active === number ? "true" : undefined}
              aria-label={`Câu ${number}, ${status}${flagged ? ", đánh dấu xem lại" : ""}`}
              onClick={() => onNavigate(number)}
            >
              {number}
              {flagged && <span className="exam-flag-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <ul className="exam-legend">
        <li><span className="exam-key exam-key--answered" />Đã trả lời</li>
        <li><span className="exam-key" />Chưa trả lời</li>
        <li><span className="exam-key exam-key--flagged" />Xem lại</li>
      </ul>
      <p className="exam-nav-summary"><strong>{answeredQuestions.size}</strong>/{total} câu · <strong>{flags.size}</strong> xem lại</p>
      <div className="exam-nav-step">
        <button type="button" className="exam-button exam-button--icon" aria-label="Câu trước"
          disabled={previous === undefined} onClick={() => previous !== undefined && onNavigate(previous)}>
          <ArrowLeft size={16} aria-hidden="true" />
        </button>
        <button type="button" className="exam-button exam-button--icon" aria-label="Câu sau"
          disabled={next === undefined} onClick={() => next !== undefined && onNavigate(next)}>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
