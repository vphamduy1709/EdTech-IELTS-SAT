import { useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog.tsx";
import { QuestionTypeEditor } from "./QuestionTypeEditor.tsx";
import type { Passage, Question, QuestionGroup, QuestionType } from "./exam.types.ts";
import {
  MAX_PASSAGES,
  QUESTION_TYPE_LABELS,
  changeType,
  duplicateQuestion,
  emptyGroup,
  emptyPassage,
  hasData,
  move,
  nodeAnchor,
  questionAnchor,
  questionAfter,
  questionNumbers,
  type IssueMap,
} from "./examDraft.ts";

interface Props {
  passages: Passage[];
  locked: boolean;
  issues: IssueMap;
  onChange: (passages: Passage[]) => void;
}

interface PendingTypeChange {
  question: Question;
  number: number;
  type: QuestionType;
}

/** Trình soạn đề Reading: 1–3 passage, nhóm câu có hướng dẫn, 3 dạng câu (FR-EXM-01, 02, 05). */
// AC: AC1-US-EXM-01, AC2-US-EXM-01, AC1-US-EXM-03
export function ReadingExamEditor({ passages, locked, issues, onChange }: Props) {
  const [pending, setPending] = useState<PendingTypeChange | null>(null);
  const numbers = questionNumbers(passages);

  const updatePassage = (pi: number, patch: Partial<Passage>) =>
    onChange(passages.map((p, i) => (i === pi ? { ...p, ...patch } : p)));
  const updateGroups = (pi: number, groups: QuestionGroup[]) => updatePassage(pi, { groups });
  const updateGroup = (pi: number, gi: number, patch: Partial<QuestionGroup>) =>
    updateGroups(pi, passages[pi].groups.map((g, i) => (i === gi ? { ...g, ...patch } : g)));
  const updateQuestions = (pi: number, gi: number, questions: Question[]) => updateGroup(pi, gi, { questions });
  const replaceQuestion = (next: Question) =>
    onChange(passages.map((p) => ({
      ...p,
      groups: p.groups.map((g) => ({ ...g, questions: g.questions.map((q) => (q.id === next.id ? next : q)) })),
    })));

  // AC: AC1-US-EXM-02, AC2-US-EXM-02
  const requestType = (question: Question, type: QuestionType) => {
    if (question.type === type) return;
    if (hasData(question)) setPending({ question, number: numbers.get(question.id) ?? 0, type });
    else replaceQuestion(changeType(question, type));
  };

  const rangeLabel = (group: QuestionGroup) => {
    if (group.questions.length === 0) return "chưa có câu";
    const first = numbers.get(group.questions[0].id);
    const last = numbers.get(group.questions[group.questions.length - 1].id);
    return first === last ? `Câu ${first}` : `Câu ${first}–${last}`;
  };

  return (
    <div className="exam-editor-grid">
      <nav className="exam-card exam-outline" aria-label="Cấu trúc đề">
        <p className="exam-hint" style={{ padding: "0 0.625rem 0.25rem", textTransform: "uppercase" }}>Cấu trúc đề</p>
        {passages.map((passage, pi) => (
          <div key={passage.id} style={{ display: "grid", gap: "0.125rem" }}>
            <a href={`#${nodeAnchor(passage.id)}`}>
              <span>Passage {pi + 1}</span>
              <span className="exam-hint">{passage.groups.reduce((n, g) => n + g.questions.length, 0)} câu</span>
            </a>
            {passage.groups.map((group) => (
              <a key={group.id} href={`#${nodeAnchor(group.id)}`} className="exam-outline-group">
                <span>{rangeLabel(group)}</span>
              </a>
            ))}
          </div>
        ))}
        {Object.keys(issues).filter((id) => numbers.has(id)).map((id) => (
          <a key={id} href={`#${questionAnchor(id)}`} className="exam-outline-error">Câu {numbers.get(id)} cần sửa</a>
        ))}
        {!locked && (
          <div style={{ display: "grid", gap: "0.25rem", marginTop: "0.5rem", paddingTop: "0.5rem", borderTop: "1px solid var(--border)" }}>
            <button type="button" className="exam-btn exam-btn-ghost exam-btn-sm" disabled={passages.length >= MAX_PASSAGES}
              onClick={() => onChange([...passages, emptyPassage()])}>+ Thêm passage</button>
            <p className="exam-hint" style={{ padding: "0 0.625rem" }}>Tối đa 3 passage. Số câu tự đánh lại.</p>
          </div>
        )}
      </nav>

      <div style={{ display: "grid", gap: "1.25rem", minWidth: 0 }}>
        {passages.length === 0 && (
          <div className="exam-card exam-card-body">
            <p>Đề chưa có passage nào.</p>
            {!locked && <div><button type="button" className="exam-btn exam-btn-primary" onClick={() => onChange([emptyPassage()])}>+ Thêm passage</button></div>}
          </div>
        )}
        {passages.map((passage, pi) => (
          <section key={passage.id} id={nodeAnchor(passage.id)} aria-label={`Passage ${pi + 1}`} style={{ display: "grid", gap: "1.25rem" }}>
            <div className="exam-card">
              <div className="exam-card-head">
                <h2 style={{ fontSize: "1rem" }}>Passage {pi + 1}</h2>
                {!locked && (
                  <span className="exam-row exam-spacer">
                    <button type="button" className="exam-btn exam-btn-ghost exam-btn-sm" disabled={pi === 0}
                      aria-label={`Đưa passage ${pi + 1} lên`} onClick={() => onChange(move(passages, pi, -1))}>↑</button>
                    <button type="button" className="exam-btn exam-btn-ghost exam-btn-sm" disabled={pi === passages.length - 1}
                      aria-label={`Đưa passage ${pi + 1} xuống`} onClick={() => onChange(move(passages, pi, 1))}>↓</button>
                    <button type="button" className="exam-btn exam-btn-danger exam-btn-sm"
                      aria-label={`Xóa passage ${pi + 1}`} onClick={() => onChange(passages.filter((_, i) => i !== pi))}>Xóa</button>
                  </span>
                )}
              </div>
              <div className="exam-card-body">
                <div className="exam-field">
                  <label htmlFor={`${passage.id}-title`}>Tiêu đề passage {pi + 1}</label>
                  <input id={`${passage.id}-title`} className="exam-input" value={passage.title} disabled={locked}
                    onChange={(e) => updatePassage(pi, { title: e.target.value })} />
                </div>
                <div className="exam-field">
                  <label htmlFor={`${passage.id}-content`}>Nội dung passage {pi + 1}</label>
                  <textarea id={`${passage.id}-content`} className="exam-textarea" rows={8} value={passage.content} disabled={locked}
                    onChange={(e) => updatePassage(pi, { content: e.target.value })} />
                  <span className="exam-hint">Dán từ Word hay PDF. Xuống dòng và chia đoạn được giữ nguyên.</span>
                </div>
                <IssueList messages={issues[passage.id]} />
              </div>
            </div>

            {passage.groups.map((group, gi) => {
              const lastType = group.questions[group.questions.length - 1]?.type;
              return (
                <div key={group.id} id={nodeAnchor(group.id)} className="exam-card" role="group" aria-label={`Nhóm ${rangeLabel(group)}`}>
                  <div className="exam-card-head">
                    <h3 style={{ fontSize: "1rem" }}>Nhóm {rangeLabel(group)}</h3>
                    {lastType && <span className="exam-sub">· {QUESTION_TYPE_LABELS[lastType]}</span>}
                    {!locked && (
                      <span className="exam-row exam-spacer">
                        <button type="button" className="exam-btn exam-btn-ghost exam-btn-sm" disabled={gi === 0}
                          aria-label={`Đưa nhóm ${rangeLabel(group)} lên`} onClick={() => updateGroups(pi, move(passage.groups, gi, -1))}>↑</button>
                        <button type="button" className="exam-btn exam-btn-ghost exam-btn-sm" disabled={gi === passage.groups.length - 1}
                          aria-label={`Đưa nhóm ${rangeLabel(group)} xuống`} onClick={() => updateGroups(pi, move(passage.groups, gi, 1))}>↓</button>
                        <button type="button" className="exam-btn exam-btn-danger exam-btn-sm" aria-label={`Xóa nhóm ${rangeLabel(group)}`}
                          onClick={() => updateGroups(pi, passage.groups.filter((_, i) => i !== gi))}>Xóa</button>
                      </span>
                    )}
                  </div>
                  <div className="exam-card-body">
                    <div className="exam-field">
                      <label htmlFor={`${group.id}-instructions`}>Hướng dẫn của nhóm {rangeLabel(group)}</label>
                      <textarea id={`${group.id}-instructions`} className="exam-textarea" rows={2} value={group.instructions} disabled={locked}
                        onChange={(e) => updateGroup(pi, gi, { instructions: e.target.value })} />
                      <span className="exam-hint">Học sinh thấy dòng này trên đầu nhóm câu.</span>
                    </div>
                    <IssueList messages={issues[group.id]} />
                    {group.questions.map((question, qi) => {
                      const number = numbers.get(question.id) ?? 0;
                      const questionIssues = issues[question.id];
                      return (
                        <article key={question.id} id={questionAnchor(question.id)} tabIndex={-1} aria-label={`Câu ${number}`}
                          className={`exam-author-question${questionIssues ? " has-issue" : ""}`}>
                          <div className="exam-author-question-head">
                            <span className="exam-author-question-number">Câu {number}</span>
                            <select className="exam-select" style={{ width: "13rem" }} value={question.type} disabled={locked}
                              aria-label={`Dạng câu ${number}`}
                              onChange={(e) => requestType(question, e.target.value as QuestionType)}>
                              {(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((type) => (
                                <option key={type} value={type}>{QUESTION_TYPE_LABELS[type]}</option>
                              ))}
                            </select>
                            {!locked && (
                              <span className="exam-row exam-spacer">
                                <button type="button" className="exam-btn exam-btn-ghost exam-btn-sm" disabled={qi === 0}
                                  aria-label={`Đưa câu ${number} lên`} onClick={() => updateQuestions(pi, gi, move(group.questions, qi, -1))}>↑</button>
                                <button type="button" className="exam-btn exam-btn-ghost exam-btn-sm" disabled={qi === group.questions.length - 1}
                                  aria-label={`Đưa câu ${number} xuống`} onClick={() => updateQuestions(pi, gi, move(group.questions, qi, 1))}>↓</button>
                                <button type="button" className="exam-btn exam-btn-ghost exam-btn-sm" aria-label={`Nhân bản câu ${number}`}
                                  onClick={() => updateQuestions(pi, gi, [...group.questions.slice(0, qi + 1), duplicateQuestion(question), ...group.questions.slice(qi + 1)])}>⧉</button>
                                <button type="button" className="exam-btn exam-btn-danger exam-btn-sm" aria-label={`Xóa câu ${number}`}
                                  onClick={() => updateQuestions(pi, gi, group.questions.filter((q) => q.id !== question.id))}>Xóa</button>
                              </span>
                            )}
                          </div>
                          <div className="exam-author-question-body">
                            <QuestionTypeEditor question={question} number={number} locked={locked} invalid={questionIssues !== undefined}
                              onChange={replaceQuestion} />
                            <IssueList messages={questionIssues} />
                          </div>
                        </article>
                      );
                    })}
                    {!locked && (
                      <div className="exam-row">
                        <button type="button" className="exam-btn exam-btn-ghost exam-btn-sm"
                          onClick={() => updateQuestions(pi, gi, [...group.questions, questionAfter(group.questions[group.questions.length - 1])])}>
                          + Thêm câu · {QUESTION_TYPE_LABELS[lastType ?? "MULTIPLE_CHOICE"]}
                        </button>
                        <span className="exam-hint">Câu mới lấy dạng của câu liền trước.</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {!locked && (
              <button type="button" className="exam-add-group" onClick={() => updateGroups(pi, [...passage.groups, emptyGroup()])}>
                + Thêm nhóm câu vào passage {pi + 1}
              </button>
            )}
          </section>
        ))}
      </div>

      {pending && (
        <ConfirmDialog
          title={`Đổi câu ${pending.number} sang ${QUESTION_TYPE_LABELS[pending.type]}?`}
          message={`Nội dung và đáp án của câu ${pending.number} sẽ bị xóa vì dạng ${QUESTION_TYPE_LABELS[pending.type]} không dùng các trường này.`}
          confirmLabel="Đổi dạng"
          cancelLabel="Giữ dạng cũ"
          danger
          onCancel={() => setPending(null)}
          onConfirm={() => {
            replaceQuestion(changeType(pending.question, pending.type));
            setPending(null);
          }}
        />
      )}
    </div>
  );
}

function IssueList({ messages }: { messages?: string[] }) {
  if (!messages?.length) return null;
  return <ul className="exam-issues">{messages.map((m) => <li key={m}>{m}</li>)}</ul>;
}
