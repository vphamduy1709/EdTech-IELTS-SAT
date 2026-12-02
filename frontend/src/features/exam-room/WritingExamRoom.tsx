import { useState } from "react";
import { ExamRoom } from "./ExamRoom.tsx";
import { SplitPane } from "./SplitPane.tsx";
import { writingExam } from "./mockData.ts";

export function WritingExamRoom({ candidateName }: { candidateName: string }) {
  const [essay, setEssay] = useState("");
  const words = essay.match(/\S+/gu)?.length ?? 0;
  const { durationSeconds, minWords, title, prompt, instructions } = writingExam;

  return (
    <ExamRoom candidateName={candidateName} durationSeconds={durationSeconds} details={{ skill: "Writing", words, minWords }}>
      <SplitPane
        leftLabel="Đề bài"
        rightLabel="Bài làm"
        left={
          <article className="exam-passage">
            <p className="exam-section-label">Writing Task 2</p>
            <h2 lang="en">{title}</h2>
            <div className="exam-writing-prompt" lang="en">
              <p>{prompt}</p>
              <p>{instructions}</p>
              <p>Write at least {minWords} words.</p>
            </div>
          </article>
        }
        right={
          <div className="exam-editor">
            <h2><label htmlFor="exam-essay">Bài luận của bạn</label></h2>
            <textarea
              id="exam-essay"
              lang="en"
              value={essay}
              spellCheck={false}
              onChange={(event) => setEssay(event.target.value)}
              aria-describedby="exam-word-count"
              placeholder="Nhập bài luận tại đây…"
            />
            <output id="exam-word-count" aria-label="Số từ" htmlFor="exam-essay"><strong>{words}</strong> / {minWords} từ</output>
          </div>
        }
      />
    </ExamRoom>
  );
}
