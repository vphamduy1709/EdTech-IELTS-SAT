const stateLabels = {
  answered: "đã trả lời",
  unanswered: "chưa trả lời",
  flagged: "xem lại",
};

type QuestionState = keyof typeof stateLabels;

interface QuestionNavigatorFooterProps {
  passages: readonly (readonly number[])[];
  answers: Record<number, string>;
  flags: ReadonlySet<number>;
  active: number;
  onNavigate: (number: number) => void;
}

export function QuestionNavigatorFooter({ passages, answers, flags, active, onNavigate }: QuestionNavigatorFooterProps) {
  return (
    <nav className="exam-footer" aria-label="Điều hướng câu hỏi">
      <div className="exam-nav-groups">
        {passages.map((numbers, index) => (
          <div className="exam-nav-group" key={numbers[0]}>
            <span>Bài đọc {index + 1}</span>
            <div className="exam-nav-buttons">
              {numbers.map((number) => {
                const state: QuestionState = flags.has(number) ? "flagged" : answers[number]?.trim() ? "answered" : "unanswered";
                return (
                  <button
                    type="button"
                    key={number}
                    className={`exam-question-link exam-question-link--${state}`}
                    aria-current={active === number ? "true" : undefined}
                    aria-label={`Câu ${number}, ${stateLabels[state]}`}
                    onClick={() => onNavigate(number)}
                  >
                    {number}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <ul className="exam-legend">
        {Object.entries(stateLabels).map(([state, label]) => (
          <li key={state}><span className={`exam-key exam-question-link--${state}`} />{label}</li>
        ))}
      </ul>
    </nav>
  );
}
