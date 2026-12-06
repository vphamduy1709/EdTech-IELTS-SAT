import { Flag } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { ExamRoom } from "./ExamRoom.tsx";
import { saveIndicatorOf, type AutosaveController } from "./storage/useAutosave.ts";
import { readingExam, readingQuestionId, type ReadingQuestion } from "./mockData.ts";
import { QuestionNavigatorFooter } from "./QuestionNavigatorFooter.tsx";
import { SplitPane } from "./SplitPane.tsx";

const questionNumbers = readingExam.passages.map((passage) =>
  passage.groups.flatMap((group) => group.questions.map(({ number }) => number)),
);
const allQuestions = questionNumbers.flat();

function restoredState(autosave?: AutosaveController) {
  const answers: Record<number, string> = {};
  const flags = new Set<number>();
  for (const number of allQuestions) {
    const draft = autosave?.restored.get(readingQuestionId(number));
    if (draft?.kind !== "reading") continue;
    if (draft.value !== null) answers[number] = draft.value;
    if (draft.markedForReview) flags.add(number);
  }
  return { answers, flags };
}

function QuestionInput({ question, value, onChange }: {
  question: ReadingQuestion;
  value: string;
  onChange: (value: string) => void;
}) {
  const label = `${question.number} ${question.prompt}`;
  if (question.type === "gap_fill") {
    const [before, after] = question.prompt.split("___");
    return (
      <p className="exam-gap">
        {before}
        <input type="text" aria-label={label} autoComplete="off" spellCheck={false} value={value} onChange={(event) => onChange(event.target.value)} />
        {after}
      </p>
    );
  }

  const choices = question.type === "mcq_single" ? question.options
    : question.variant === "TFNG" ? ["True", "False", "Not Given"] : ["Yes", "No", "Not Given"];

  return (
    <>
      <p className="exam-question-prompt">{question.prompt}</p>
      <fieldset className={`exam-choices${question.type === "tfng" ? " exam-choices--inline" : ""}`} aria-label={label}>
        {choices.map((option, index) => {
          const letter = String.fromCharCode(65 + index);
          const choiceValue = question.type === "mcq_single" ? letter : option;
          return (
            <label key={choiceValue} className="exam-choice">
              <input type="radio" name={`question-${question.number}`} checked={value === choiceValue} onChange={() => onChange(choiceValue)} />
              <span>{question.type === "mcq_single" && <b>{letter}</b>}{option}</span>
            </label>
          );
        })}
      </fieldset>
    </>
  );
}

export function ReadingExamRoom({ candidateName, autosave }: { candidateName: string; autosave?: AutosaveController }) {
  const [answers, setAnswers] = useState<Record<number, string>>(() => restoredState(autosave).answers);
  const [flags, setFlags] = useState<ReadonlySet<number>>(() => restoredState(autosave).flags);
  const [selection, setSelection] = useState({ passageIndex: 0, number: questionNumbers[0][0] });
  const passageContent = useRef<HTMLElement>(null);
  const questionContent = useRef<HTMLFieldSetElement>(null);
  const questionHeadings = useRef(new Map<number, HTMLHeadingElement>());
  const navigateAfterRender = useRef(false);

  const { passageIndex, number: active } = selection;
  const passage = readingExam.passages[passageIndex];
  const currentNumbers = questionNumbers[passageIndex];
  const position = allQuestions.indexOf(active);
  const answeredQuestions = new Set(allQuestions.filter((number) => answers[number]?.trim()));

  useLayoutEffect(() => {
    for (const content of [passageContent.current, questionContent.current]) {
      const panel = content?.parentElement;
      if (panel) panel.scrollTop = 0;
    }
  }, [passageIndex]);

  useLayoutEffect(() => {
    if (!navigateAfterRender.current) return;
    navigateAfterRender.current = false;
    const heading = questionHeadings.current.get(selection.number);
    heading?.focus({ preventScroll: true });
    heading?.parentElement?.scrollIntoView?.({ block: "start" });
  }, [selection]);

  function navigate(number: number) {
    navigateAfterRender.current = true;
    setSelection({ passageIndex: questionNumbers.findIndex((numbers) => numbers.includes(number)), number });
  }

  function selectPart(index: number) {
    if (index !== passageIndex) setSelection({ passageIndex: index, number: questionNumbers[index][0] });
  }

  function persist(number: number, value: string | undefined, flagged: boolean) {
    autosave?.save(readingQuestionId(number), { kind: "reading", value: value ? value : null, markedForReview: flagged });
  }

  function answer(number: number, value: string) {
    setAnswers((previous) => ({ ...previous, [number]: value }));
    persist(number, value, flags.has(number));
  }

  function toggleFlag(number: number) {
    const flagged = !flags.has(number);
    setFlags((previous) => {
      const next = new Set(previous);
      if (flagged) next.add(number);
      else next.delete(number);
      return next;
    });
    persist(number, answers[number], flagged);
  }

  return (
    <ExamRoom
      candidateName={candidateName}
      durationSeconds={readingExam.durationSeconds}
      details={{ skill: "Reading", unanswered: allQuestions.length - answeredQuestions.size, flagged: flags.size }}
      persistence={autosave && {
        offline: autosave.offline,
        locked: autosave.locked,
        saveIndicator: saveIndicatorOf(autosave),
        onSubmitted: () => void autosave.clear(),
      }}
      part={{
        title: `Part ${passageIndex + 1}`,
        instruction: `Read the text and answer questions ${currentNumbers[0]}–${currentNumbers[currentNumbers.length - 1]}.`,
        controls: (
          <div className="exam-part-tabs" role="tablist" aria-label="Chọn Part">
            {questionNumbers.map((numbers, index) => {
              const partTitle = `Part ${index + 1}`;
              const progress = `${numbers.filter((number) => answeredQuestions.has(number)).length}/${numbers.length}`;
              return (
                <button
                  key={numbers[0]}
                  id={`exam-part-${index + 1}`}
                  type="button"
                  role="tab"
                  aria-selected={index === passageIndex}
                  aria-description="Số câu đã trả lời trên tổng số câu"
                  aria-controls={index === passageIndex ? "exam-reading-part" : undefined}
                  tabIndex={index === passageIndex ? 0 : -1}
                  onClick={() => selectPart(index)}
                  onKeyDown={(event) => {
                    const last = questionNumbers.length - 1;
                    const targets: Record<string, number> = {
                      ArrowLeft: index === 0 ? last : index - 1,
                      ArrowRight: index === last ? 0 : index + 1,
                      Home: 0,
                      End: last,
                    };
                    if (!Object.hasOwn(targets, event.key)) return;
                    const target = targets[event.key];
                    event.preventDefault();
                    selectPart(target);
                    event.currentTarget.parentElement?.querySelectorAll("button")[target]?.focus();
                  }}
                >
                  {partTitle}{" "}
                  <span>{progress}</span>
                </button>
              );
            })}
          </div>
        ),
      }}
      footer={<QuestionNavigatorFooter numbers={currentNumbers} answeredQuestions={answeredQuestions} flags={flags} active={active}
        total={allQuestions.length} previous={allQuestions[position - 1]} next={allQuestions[position + 1]} onNavigate={navigate} />}
    >
      <div className="exam-part-panel" role="tabpanel" id="exam-reading-part" aria-labelledby={`exam-part-${passageIndex + 1}`}>
        <SplitPane
          leftLabel="Bài đọc"
          rightLabel="Câu hỏi"
          left={
            <article className="exam-passage" ref={passageContent} lang="en">
              <h2>{passage.title}</h2>
              <div className="exam-passage-text">
                {passage.paragraphs.map((paragraph, index) => <p key={paragraph}><b>{String.fromCharCode(65 + index)}</b>{paragraph}</p>)}
              </div>
            </article>
          }
          right={
            <fieldset className="exam-question-content" ref={questionContent} disabled={Boolean(autosave?.locked)}>
              {passage.groups.map(({ instruction, questions }) => (
                <section className="exam-question-group" key={questions[0].number}>
                  <header>
                    <h2>Câu {questions[0].number}–{questions[questions.length - 1].number}</h2>
                    <p lang="en">{instruction}</p>
                  </header>
                  {questions.map((question) => {
                    const { number } = question;
                    const flagged = flags.has(number);
                    return (
                      <article
                        className={`exam-question${number === active ? " exam-question--active" : ""}`}
                        key={number}
                        onFocus={() => number !== active && setSelection({ passageIndex, number })}
                      >
                        <h3
                          className="exam-question-number"
                          tabIndex={-1}
                          ref={(heading) => {
                            if (heading) questionHeadings.current.set(number, heading);
                            else questionHeadings.current.delete(number);
                          }}
                        >
                          <span className="exam-sr-only">Câu </span>{number}
                        </h3>
                        <div className="exam-question-body" lang="en">
                          <QuestionInput question={question} value={answers[number] ?? ""} onChange={(value) => answer(number, value)} />
                        </div>
                        <button
                          type="button"
                          className="exam-flag"
                          aria-pressed={flagged}
                          aria-label={flagged ? `Bỏ đánh dấu xem lại câu ${number}` : `Đánh dấu xem lại câu ${number}`}
                          onClick={() => toggleFlag(number)}
                        >
                          <Flag size={14} aria-hidden="true" /> {flagged ? "Đã đánh dấu" : "Xem lại"}
                        </button>
                      </article>
                    );
                  })}
                </section>
              ))}
            </fieldset>
          }
        />
      </div>
    </ExamRoom>
  );
}
