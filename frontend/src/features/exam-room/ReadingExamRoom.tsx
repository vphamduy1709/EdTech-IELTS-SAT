import { useLayoutEffect, useRef, useState } from "react";
import { ExamRoom } from "./ExamRoom.tsx";
import { readingExam, type ReadingQuestion } from "./mockData.ts";
import { QuestionNavigatorFooter } from "./QuestionNavigatorFooter.tsx";
import { SplitPane } from "./SplitPane.tsx";

const questionNumbers = readingExam.passages.map((passage) =>
  passage.groups.flatMap((group) => group.questions.map(({ number }) => number)),
);

const totalQuestions = questionNumbers.flat().length;

function QuestionInput({ question, value, onChange }: {
  question: ReadingQuestion;
  value: string;
  onChange: (value: string) => void;
}) {
  const label = `${question.number} ${question.prompt}`;
  if (question.type === "gap_fill") {
    return (
      <label className="exam-gap">
        {label}
        <input type="text" autoComplete="off" value={value} onChange={(event) => onChange(event.target.value)} />
      </label>
    );
  }

  const choices = question.type === "mcq_single"
    ? question.options.map((option, index) => `${String.fromCharCode(65 + index)}. ${option}`)
    : question.variant === "TFNG" ? ["True", "False", "Not Given"] : ["Yes", "No", "Not Given"];

  return (
    <fieldset className="exam-choices">
      <legend>{label}</legend>
      {choices.map((option, index) => {
        const choiceValue = question.type === "mcq_single" ? String.fromCharCode(65 + index) : option;
        return (
          <label key={choiceValue} className="exam-choice">
            <input type="radio" name={`question-${question.number}`} checked={value === choiceValue} onChange={() => onChange(choiceValue)} />
            {option}
          </label>
        );
      })}
    </fieldset>
  );
}

export function ReadingExamRoom({ candidateName }: { candidateName: string }) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [flags, setFlags] = useState<ReadonlySet<number>>(() => new Set());
  const [selection, setSelection] = useState({ passageIndex: 0, number: questionNumbers[0][0] });
  const passageContent = useRef<HTMLElement>(null);
  const questionHeadings = useRef(new Map<number, HTMLHeadingElement>());
  const navigateAfterRender = useRef(false);

  const { passageIndex, number: active } = selection;
  const passage = readingExam.passages[passageIndex];
  const answered = Object.values(answers).filter((answer) => answer.trim().length > 0).length;

  useLayoutEffect(() => {
    const panel = passageContent.current?.parentElement;
    if (panel) panel.scrollTop = 0;
  }, [passageIndex]);

  useLayoutEffect(() => {
    if (!navigateAfterRender.current) return;
    navigateAfterRender.current = false;
    const heading = questionHeadings.current.get(selection.number);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView?.({ block: "start" });
  }, [selection]);

  function navigate(number: number) {
    navigateAfterRender.current = true;
    setSelection({ passageIndex: questionNumbers.findIndex((numbers) => numbers.includes(number)), number });
  }

  function toggleFlag(number: number) {
    setFlags((previous) => {
      const next = new Set(previous);
      if (next.has(number)) next.delete(number);
      else next.add(number);
      return next;
    });
  }

  return (
    <ExamRoom
      candidateName={candidateName}
      durationSeconds={readingExam.durationSeconds}
      details={{ skill: "Reading", unanswered: totalQuestions - answered }}
      footer={<QuestionNavigatorFooter passages={questionNumbers} answers={answers} flags={flags} active={active} onNavigate={navigate} />}
    >
      <SplitPane
        leftLabel="Bài đọc"
        rightLabel="Câu hỏi"
        left={
          <article className="exam-passage" ref={passageContent}>
            <p className="exam-section-label">Bài đọc {passageIndex + 1} / {readingExam.passages.length}</p>
            <h2 lang="en">{passage.title}</h2>
            <div className="exam-passage-text" lang="en">
              {passage.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
          </article>
        }
        right={
          <div>
            <p className="exam-section-label">Bài đọc {passageIndex + 1} · Câu hỏi</p>
            {passage.groups.map(({ instruction, questions }) => (
              <section className="exam-question-group" key={questions[0].number}>
                <h2>Câu {questions[0].number}–{questions[questions.length - 1].number}</h2>
                <p lang="en" className="exam-group-instruction">{instruction}</p>
                {questions.map((question) => {
                  const { number } = question;
                  const flagged = flags.has(number);
                  return (
                    <article className="exam-question" key={number}>
                      <div className="exam-question-top">
                        <h3
                          tabIndex={-1}
                          ref={(heading) => {
                            if (heading) questionHeadings.current.set(number, heading);
                            else questionHeadings.current.delete(number);
                          }}
                        >
                          Câu {number}
                        </h3>
                        <button
                          type="button"
                          className="exam-flag"
                          aria-pressed={flagged}
                          aria-label={flagged ? `Bỏ đánh dấu xem lại câu ${number}` : `Đánh dấu xem lại câu ${number}`}
                          onClick={() => toggleFlag(number)}
                        >
                          <span aria-hidden="true">{flagged ? "⚑" : "⚐"}</span> Xem lại
                        </button>
                      </div>
                      <div lang="en">
                        <QuestionInput question={question} value={answers[number] ?? ""} onChange={(value) => setAnswers((previous) => ({ ...previous, [number]: value }))} />
                      </div>
                    </article>
                  );
                })}
              </section>
            ))}
          </div>
        }
      />
    </ExamRoom>
  );
}
