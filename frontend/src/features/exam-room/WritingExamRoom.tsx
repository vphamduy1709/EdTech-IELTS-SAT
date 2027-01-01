import { useEffect, useState } from "react";
import { ExamRoom, type ExamPersistence } from "./ExamRoom.tsx";
import { mockWritingModel, type WritingExamModel } from "./examModel.ts";
import { SplitPane } from "./SplitPane.tsx";
import { writingExam } from "./mockData.ts";
import { saveIndicatorOf, type AutosaveController } from "./storage/useAutosave.ts";

// AC: AC1-US-TAKE-03
export function WritingExamRoom({ candidateName, autosave, exam = mockWritingModel, durationSeconds = writingExam.durationSeconds, live }: {
  candidateName: string;
  autosave?: AutosaveController;
  /** Đề hiển thị; mặc định là đề giả của T-022. */
  exam?: WritingExamModel;
  durationSeconds?: number;
  /** Phòng thi thật (T-028): nộp bài, đồng hồ theo server, thông báo. */
  live?: Pick<ExamPersistence, "submit" | "endsAt" | "onTimeUp" | "notice">;
}) {
  const { essayQuestionId, minWords, prompt } = exam;
  const [essay, setEssay] = useState(() => {
    const draft = autosave?.restored.get(essayQuestionId);
    return draft?.kind === "writing" ? draft.essay : "";
  });
  const words = essay.match(/\S+/gu)?.length ?? 0;
  const wordsRemaining = Math.max(0, minWords - words);
  const minutes = Math.round(durationSeconds / 60);

  // AC: AC4-US-TAKE-06
  // Bản canonical mới hơn từ server (ví dụ học sinh viết tiếp ở máy khác): áp vào giao diện.
  const remote = autosave?.remote;
  useEffect(() => {
    const draft = remote?.version ? remote.answers.get(essayQuestionId) : undefined;
    if (draft?.kind === "writing") setEssay(draft.essay);
  }, [remote, essayQuestionId]);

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
        ...live,
      }}
      part={{ title: "Part 2", instruction: `You should spend about ${minutes} minutes on this task. Write at least ${minWords} words.` }}
      footer={<footer className="exam-footer exam-footer--writing"><strong>Part 2</strong><span className="exam-task-badge">Task 2</span></footer>}
    >
      <SplitPane
        leftLabel="Đề bài"
        rightLabel="Bài làm"
        left={
          <article className="exam-passage">
            <p className="exam-section-label">Writing Task 2</p>
            <div className="exam-writing-prompt" lang="en">
              {prompt.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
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
                autosave?.save(essayQuestionId, { kind: "writing", essay: event.target.value });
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
