import { useId } from "react";
import "./classroom.css";

// View model tối thiểu; API-15 T-016 đã trả className trực tiếp và title có thể null.
export interface UpcomingSession {
  id: string;
  className: string;
  title: string | null;
  startsAt: string;
  endsAt: string;
  meetingUrl: string;
}

function isMeetingUrl(value: string) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export function UpcomingSessionsList({ sessions }: { sessions: UpcomingSession[] }) {
  const id = useId();
  const sorted = [...sessions].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const timeFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });

  return (
    <section className="classroom-schedule" aria-labelledby={id}>
      <h2 id={id}>Buổi học sắp tới</h2>
      {sorted.length === 0 ? <p>Chưa có buổi học sắp tới.</p> : (
        <ul>
          {sorted.map((session) => (
            <li key={session.id}>
              <h3>{session.title || "Buổi học"}</h3>
              <p>{session.className}</p>
              <p>
                <time dateTime={session.startsAt}>{timeFormat.format(new Date(session.startsAt))}</time>
                {" – "}
                <time dateTime={session.endsAt}>{timeFormat.format(new Date(session.endsAt))}</time>
              </p>
              {isMeetingUrl(session.meetingUrl) ? (
                <a href={session.meetingUrl} target="_blank" rel="noopener noreferrer" aria-label={`Vào buổi học ${session.title || "Buổi học"}`}>Vào phòng học</a>
              ) : <p className="classroom-error">Link phòng học không hợp lệ.</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
