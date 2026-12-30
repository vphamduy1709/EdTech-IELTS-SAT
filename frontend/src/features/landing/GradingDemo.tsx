import { useState } from "react";

const CRITERIA = ["TR", "CC", "LR", "GRA"] as const;
type Criterion = (typeof CRITERIA)[number];

/** Trung bình 4 tiêu chí, làm tròn tới 0.5 gần nhất: 6.25 thành 6.5, 6.75 thành 7.0. */
const overall = (scores: Record<Criterion, number>) =>
  Math.floor((CRITERIA.reduce((sum, key) => sum + scores[key], 0) / CRITERIA.length) * 2 + 0.5) / 2;

export function GradingDemo() {
  const [scores, setScores] = useState<Record<Criterion, number>>({ TR: 6.5, CC: 7, LR: 6.5, GRA: 6 });
  const change = (key: Criterion, delta: number) =>
    setScores((current) => ({ ...current, [key]: Math.min(9, Math.max(0, current[key] + delta)) }));

  return (
    <div className="lp-card">
      <p className="lp-card-head"><span>Writing Task 2</span><small>287 từ</small></p>
      <div className="lp-grade">
        <p className="lp-essay">
          On the other hand, <u>cost of a degree</u> has risen sharply, and many students expect a direct return. Courses that include internships <u>allows</u> learners to gain experience before they graduate.
        </p>
        <div>
          {CRITERIA.map((key) => (
            <div className="lp-criterion" key={key}>
              <b>{key}</b>
              <button type="button" aria-label={`Giảm ${key}`} onClick={() => change(key, -0.5)}>−</button>
              <output>{scores[key].toFixed(1)}</output>
              <button type="button" aria-label={`Tăng ${key}`} onClick={() => change(key, 0.5)}>+</button>
            </div>
          ))}
          <p className="lp-overall"><span>Band tổng</span><output aria-label="Band tổng">{overall(scores).toFixed(1)}</output></p>
        </div>
      </div>
    </div>
  );
}
