import { useEffect, useRef, useState } from "react";

const CHOICES = ["TRUE", "FALSE", "NOT GIVEN"];
const STATEMENTS = [
  { number: 1, text: "Old roofs were strong enough for wet soil." },
  { number: 2, text: "The first rooftop growers sold their lettuce to restaurants." },
];
const NUMBERS = [1, 2, 3];

const clockText = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
const timeNow = () => new Date().toLocaleTimeString("vi-VN");

/** Bản thu nhỏ để khách thử, chạy hoàn toàn trên trình duyệt và không gọi API. Phòng thi thật ở features/exam-room. */
export function ExamRoomDemo() {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [online, setOnline] = useState(true);
  const [pending, setPending] = useState<number[]>([]);
  const [status, setStatus] = useState("Bài làm được lưu sau mỗi câu trả lời.");
  const [secondsLeft, setSecondsLeft] = useState(59 * 60 + 56);
  const saving = useRef<number | undefined>(undefined);

  useEffect(() => {
    const tick = window.setInterval(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(saving.current);
    };
  }, []);

  const answer = (number: number, value: string) => {
    setAnswers((current) => ({ ...current, [number]: value }));
    window.clearTimeout(saving.current);
    if (!online) {
      const next = pending.includes(number) ? pending : [...pending, number];
      setPending(next);
      setStatus(`Mất mạng. ${next.length} câu đã lưu trên máy này, chờ gửi lên.`);
      return;
    }
    setStatus("Đang lưu…");
    saving.current = window.setTimeout(() => setStatus(`Đã lưu lúc ${timeNow()}`), 600);
  };

  const toggleNetwork = () => {
    window.clearTimeout(saving.current);
    setOnline(!online);
    if (online) {
      setStatus("Mất mạng. Cứ làm tiếp, bài vẫn lưu trên máy này.");
      return;
    }
    setStatus(pending.length ? `Có mạng lại. Đã gửi ${pending.length} câu lên lúc ${timeNow()}` : "Có mạng lại. Không câu nào bị mất.");
    setPending([]);
  };

  return (
    <div className="lp-room">
      <div className="lp-room-bar">
        <b>Reading, đề thử</b>
        <span className="lp-clock" role="timer" aria-label="Thời gian còn lại">{clockText(secondsLeft)}</span>
        <button className="lp-network" type="button" role="switch" aria-checked={online} onClick={toggleNetwork}>
          <span>{online ? "Đang có mạng" : "Đã tắt mạng"}</span><i aria-hidden="true" />
        </button>
      </div>
      <p className={online ? "lp-room-status" : "lp-room-status lp-room-status-off"} role="status">{status}</p>
      <div className="lp-split">
        <div className="lp-passage" tabIndex={0} role="region" aria-label="Bài đọc">
          <h4>Farms above the street</h4>
          <p>For most of the twentieth century, the flat roofs of large cities were left to water tanks and pigeons. In the early 2000s a few residents began to grow lettuce there, mainly for their own kitchens.</p>
          <p>The first obstacle was weight. Wet soil is heavy, and many older buildings could not carry it. <mark>Trays filled with light mineral wool solved the problem</mark>, because they hold water without the mass of earth.</p>
          <p>Supporters point out that a planted roof also keeps the rooms below cooler in summer. Critics reply that rooftop farms supply only a small fraction of the food a city eats, and that they will never replace fields.</p>
        </div>
        <div>
          {STATEMENTS.map(({ number, text }) => (
            <div className="lp-question" key={number}>
              <p>{number}. {text}</p>
              <div className="lp-choices" role="group" aria-label={`Câu ${number}`}>
                {CHOICES.map((choice) => (
                  <button key={choice} type="button" aria-pressed={answers[number] === choice} onClick={() => answer(number, choice)}>{choice}</button>
                ))}
              </div>
            </div>
          ))}
          <div className="lp-question">
            <p>
              3. Critics say rooftop farms supply only a small{" "}
              <input autoComplete="off" aria-label="Câu 3, điền một từ" value={answers[3] ?? ""} onChange={(event) => answer(3, event.target.value)} />{" "}
              of a city&apos;s food.
            </p>
          </div>
        </div>
      </div>
      <div className="lp-room-foot">
        {NUMBERS.map((number) => <span key={number} className={answers[number]?.trim() ? "lp-done" : undefined}>{number}</span>)}
        <small>Đã trả lời {NUMBERS.filter((number) => answers[number]?.trim()).length} trên 3 câu</small>
      </div>
    </div>
  );
}
