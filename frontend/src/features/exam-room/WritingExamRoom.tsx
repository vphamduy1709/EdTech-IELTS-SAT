import { useState } from "react";
import { ExamRoom } from "./ExamRoom.tsx";
import { SplitPane } from "./SplitPane.tsx";
import { WRITING_QUESTION_ID, writingExam } from "./mockData.ts";
import { saveIndicatorOf, type AutosaveController } from "./storage/useAutosave.ts";

export function WritingExamRoom({ candidateName, autosave }: { candidateName: string; autosave?: AutosaveController }) {
  const [essay, setEssay] = useState(() => {
    const draft = autosave?.restored.get(WRITING_QUESTION_ID);
    return draft?.kind === "writing" ? draft.essay : "";
  });
  const words = essay.match(/\S+/gu)?.length ?? 0;
  const { durationSeconds, minWords, prompt, task, instructions } = writingExam;
  const wordsRemaining = Math.max(0, minWords - words);

  return (
    <ExamRoom
      candidateName={candidateName}
      durationSeconds={durationSeconds}
      details={{ skill: "Writing", words, minWords }}
      persistence={autosave && {
        offline: autosave.offline,
        locked: autosave.locked,
        saveIndicator: saveIndicatorOf(autosave),
        onSubmitted: () => void autosave.clear(),
      }}
      part={{ title: "Part 2", instruction: `You should spend about ${durationSeconds / 60} minutes on this task. Write at least ${minWords} words.` }}
      footer={<footer className="exam-footer exam-footer--writing"><strong>Part 2</strong><span className="exam-task-badge">Task 2</span></footer>}
    >
      <SplitPane
        leftLabel="Đề bài"
        rightLabel="Bài làm"
        left={
          <article className="exam-passage">
            <p className="exam-section-label">Writing Task 2</p>
            <div className="exam-writing-prompt" lang="en">
              <p>{prompt}</p>
              <p><strong>{task}</strong></p>
              <p>{instructions}</p>
            </div>
            <p className="exam-writing-minimum">Viết ít nhất <strong>{minWords} từ</strong>.</p>
          </article>
        }
        right={
          <div className="exam-editor">
            <label className="exam-sr-only" htmlFor="exam-essay">Bài luận của bạn</label>
            <textarea
              id="exam-essay"
              lang="en"
              value={essay}
              spellCheck={false}
              readOnly={Boolean(autosave?.locked)}
              onChange={(event) => {
                setEssay(event.target.value);
                autosave?.save(WRITING_QUESTION_ID, { kind: "writing", essay: event.target.value });
              }}
              aria-describedby="exam-word-count"
              placeholder="Bắt đầu viết bài ở đây"
            />
            <div className="exam-writing-counter">
              <progress className={`exam-word-progress${wordsRemaining === 0 ? " exam-word-progress--complete" : ""}`} aria-label="Tiến độ số từ" max={minWords} value={Math.min(words, minWords)} />
              <output id="exam-word-count" aria-label="Số từ" htmlFor="exam-essay">
                <span><strong>{words}</strong> / {minWords} từ tối thiểu</span>
                <span className="exam-word-remaining">{wordsRemaining ? `Còn thiếu ${wordsRemaining} từ` : "Đã đủ số từ"}</span>
              </output>
            </div>
          </div>
        }
      />
    </ExamRoom>
  );
}
