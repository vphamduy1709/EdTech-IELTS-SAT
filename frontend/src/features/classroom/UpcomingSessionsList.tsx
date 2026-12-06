import { useId } from "react";
import type { SessionView } from "./classroom.api.ts";
import "./classroom.css";

function isMeetingUrl(value: string) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

interface Props {
  sessions: SessionView[];
  /** Mặc định là lịch sắp tới của Student (API-15); Teacher dùng cho lịch của một lớp (API-06). */
  heading?: string;
  emptyText?: string;
}

/** Danh sách buổi học theo SessionView (API contract v1.1.1): tên lớp, giờ bắt đầu/kết thúc, link phòng học. */
export function UpcomingSessionsList({ sessions, heading = "Buổi học sắp tới", emptyText = "Chưa có buổi học sắp tới." }: Props) {
  const id = useId();
  const sorted = [...sessions].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const dayFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "full" });
  const dateTimeFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });
  const timeFormat = new Intl.DateTimeFormat("vi-VN", { timeStyle: "short" });
  const days = new Map<string, SessionView[]>();
  for (const session of sorted) {
    const day = dayFormat.format(new Date(session.startsAt));
    const entries = days.get(day);
    if (entries) entries.push(session);
    else days.set(day, [session]);
  }

  return (
    <section className="classroom-schedule" aria-labelledby={id}>
      <h2 id={id}>{heading}</h2>
      {sorted.length === 0 ? <p>{emptyText}</p> : Array.from(days, ([day, entries]) => <div key={day}>
        <p className="classroom-session-date">{day}</p>
        <ul>
          {entries.map((session) => {
            const start = new Date(session.startsAt);
            const end = new Date(session.endsAt);
            return (
              <li key={session.id}>
                <div><h3>{session.className}</h3>
                <p className="classroom-hint">
                  <time dateTime={session.startsAt}>{timeFormat.format(start)}</time>
                  {" – "}
                  <time dateTime={session.endsAt}>{dayFormat.format(end) === day ? timeFormat.format(end) : dateTimeFormat.format(end)}</time>
                </p></div>
                {isMeetingUrl(session.meetingUrl) ? (
                  <a className="classroom-button" href={session.meetingUrl} target="_blank" rel="noopener noreferrer" aria-label={`Vào phòng học ${session.className} lúc ${dateTimeFormat.format(start)}`}>Vào phòng học</a>
                ) : <p className="classroom-error">Link phòng học không hợp lệ.</p>}
              </li>
            );
          })}
        </ul>
      </div>)}
    </section>
  );
}
