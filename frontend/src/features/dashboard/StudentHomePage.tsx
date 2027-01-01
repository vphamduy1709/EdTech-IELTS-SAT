import { ArrowRight, BookOpen, CalendarDays, ClipboardList, KeyRound, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useResource } from "../../lib/useResource.ts";
import { AssignmentTime } from "../assignment/AssignmentTiming.tsx";
import { skillLabels, statusLabels } from "../assignment/assignment.labels.ts";
import { nextAssignmentRefresh } from "../assignment/assignment.refresh.ts";
import { useAuth } from "../auth/useAuth.ts";
import { isMeetingUrl } from "../classroom/meeting-url.ts";
import { getStudentHome } from "./student-home.api.ts";
import "./student-home.css";

const weekday = new Intl.DateTimeFormat("vi-VN", { weekday: "short" });
const shortDate = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit" });
const timeOfDay = new Intl.DateTimeFormat("vi-VN", { timeStyle: "short" });
const assignmentPath = (id: string) => `/student/assignments/${id}`;

// AC: AC1-US-DSH-01
export function StudentHomePage() {
  const { user } = useAuth();
  const [revision, setRevision] = useState(0);
  const { data, loading, error } = useResource(getStudentHome, revision);
  const assignments = data?.dueAssignments ?? [];
  const sessions = data?.upcomingSessions ?? [];
  const actionable = assignments.find((assignment) => assignment.canStartOrResume);
  const nextSession = sessions[0];
  const actionableCount = assignments.filter(({ canStartOrResume }) => canStartOrResume).length;

  useEffect(() => {
    if (!data) return;
    const delay = nextAssignmentRefresh(data.dueAssignments);
    if (delay === null) return;
    const timeout = window.setTimeout(() => setRevision((value) => value + 1), delay);
    return () => window.clearTimeout(timeout);
  }, [data]);

  return (
    <div className="student-home">
      <header className="student-home-card student-home-hero">
        <div>
          <h1>Chào {user?.fullName}</h1>
          {data && <p>{actionableCount ? `Bạn có ${actionableCount} bài có thể làm ngay.` : "Bạn chưa có bài nào có thể làm ngay."}</p>}
        </div>
        <div className="student-home-actions">
          {actionable && <Link className="student-home-primary" to={assignmentPath(actionable.id)}>
            <Play size={16} aria-hidden="true" />{actionable.attemptId ? "Tiếp tục làm bài" : "Xem bài để bắt đầu"}
          </Link>}
          <Link className="student-home-button" to="/student/classes?join=1">
            <KeyRound size={16} aria-hidden="true" />Nhập mã lớp
          </Link>
        </div>
      </header>

      {loading && <p role="status">Đang tải trang chủ…</p>}
      {error && <div className="student-home-error">
        <p role="alert">Không thể tải trang chủ. {error}</p>
        <button type="button" onClick={() => setRevision((value) => value + 1)}>Thử lại</button>
      </div>}
      {data && <>
        <div className="student-home-summary">
          <div className="student-home-card student-home-stat">
            <div><p>Bài cần làm ngay</p><strong>{actionableCount} bài</strong></div>
            <span className="student-home-icon"><ClipboardList size={18} aria-hidden="true" /></span>
          </div>
          <div className="student-home-card student-home-stat">
            <div><p>Buổi học gần nhất</p><strong>{nextSession ? <AssignmentTime value={nextSession.startsAt} /> : "Chưa có"}</strong>
              {nextSession && <p>{nextSession.className}</p>}</div>
            <span className="student-home-icon" data-tone="session"><CalendarDays size={18} aria-hidden="true" /></span>
          </div>
        </div>

        <div className="student-home-panels">
          <section className="student-home-card" aria-labelledby="home-assignments">
            <header className="student-home-panel-header">
              <h2 id="home-assignments">Bài sắp đến hạn</h2>
              <Link to="/student/assignments">Xem tất cả <ArrowRight size={14} aria-hidden="true" /></Link>
            </header>
            {assignments.length === 0 ? <p className="student-home-empty">Chưa có bài sắp đến hạn.</p> :
              <ul className="student-home-list">
                {assignments.map((assignment) => <li key={assignment.id}>
                  <span className="student-home-icon" data-skill={assignment.skill}><BookOpen size={18} aria-hidden="true" /></span>
                  <div className="student-home-item">
                    <h3><Link to={assignmentPath(assignment.id)}>{assignment.title}</Link></h3>
                    <p>{skillLabels[assignment.skill]} · {assignment.durationMinutes} phút</p>
                    <p>Hạn nộp <AssignmentTime value={assignment.deadline} /></p>
                  </div>
                  <span className="student-home-badge" data-status={assignment.status}>{statusLabels[assignment.status]}</span>
                </li>)}
              </ul>}
          </section>
          <section className="student-home-card" aria-labelledby="home-sessions">
            <header className="student-home-panel-header">
              <h2 id="home-sessions">Buổi học sắp tới</h2>
              <Link to="/student/schedule">Lịch học <ArrowRight size={14} aria-hidden="true" /></Link>
            </header>
            {sessions.length === 0 ? <p className="student-home-empty">Chưa có buổi học sắp tới.</p> :
              <ul className="student-home-list">
                {sessions.map((session) => {
                  const start = new Date(session.startsAt);
                  const end = new Date(session.endsAt);
                  return <li key={session.id}>
                    <div className="student-home-date" aria-hidden="true">
                      <small>{weekday.format(start)}</small><strong>{shortDate.format(start)}</strong>
                    </div>
                    <div className="student-home-item">
                      <h3>{session.className}</h3>
                      <p><time dateTime={session.startsAt}>{timeOfDay.format(start)}</time> – {start.toDateString() === end.toDateString()
                        ? <time dateTime={session.endsAt}>{timeOfDay.format(end)}</time>
                        : <AssignmentTime value={session.endsAt} />}</p>
                      {isMeetingUrl(session.meetingUrl) && <a href={session.meetingUrl} target="_blank" rel="noopener noreferrer"
                        aria-label={`Vào phòng học ${session.className} lúc ${start.toLocaleString("vi-VN")}`}>Vào phòng học</a>}
                    </div>
                  </li>;
                })}
              </ul>}
          </section>
        </div>
      </>}
    </div>
  );
}
