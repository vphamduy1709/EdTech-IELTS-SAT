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
  const timeFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" });

  return (
    <section className="classroom-schedule" aria-labelledby={id}>
      <h2 id={id}>{heading}</h2>
      {sorted.length === 0 ? <p>{emptyText}</p> : (
        <ul>
          {sorted.map((session) => {
            const start = timeFormat.format(new Date(session.startsAt));
            return (
              <li key={session.id}>
                <h3>{session.className}</h3>
                <p>
                  <time dateTime={session.startsAt}>{start}</time>
                  {" – "}
                  <time dateTime={session.endsAt}>{timeFormat.format(new Date(session.endsAt))}</time>
                </p>
                {isMeetingUrl(session.meetingUrl) ? (
                  <a href={session.meetingUrl} target="_blank" rel="noopener noreferrer" aria-label={`Vào phòng học ${session.className} lúc ${start}`}>Vào phòng học</a>
                ) : <p className="classroom-error">Link phòng học không hợp lệ.</p>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
