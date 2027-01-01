import { ChartLine, FileText, Monitor, PenLine, Send } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ExamRoomDemo } from "./ExamRoomDemo.tsx";
import { GradingDemo } from "./GradingDemo.tsx";
import studentProfile from "./images/student-profile.webp";
import studentProfilePhone from "./images/student-profile-phone.webp";

function Copy({ title, soon, children, points }: { title: string; soon?: boolean; children?: ReactNode; points: string[] }) {
  return (
    <div className="lp-copy">
      {soon && <span className="lp-soon">Sắp có</span>}
      <h3>{title}</h3>
      {children}
      <ul>{points.map((point) => <li key={point}>{point}</li>)}</ul>
    </div>
  );
}

const DRAFT_GROUPS = [
  { range: "Câu 1 đến 4", type: "Multiple Choice", missing: null },
  { range: "Câu 5 đến 8", type: "True/False/Not Given", missing: null },
  { range: "Câu 9 đến 13", type: "Điền từ, tối đa 2 từ", missing: "Thiếu câu 9" },
];

const SUBMISSIONS = [
  { name: "Phạm Quỳnh Chi", note: "Nộp 29/11, 21:05", status: "Band 7.0", tone: "ok" },
  { name: "Vũ Ngọc Hân", note: "Nộp 30/11, 07:58", status: "Band 6.0", tone: "ok" },
  { name: "Trần Gia Bảo", note: "Bắt đầu 10:02", status: "Đang làm", tone: "active" },
  { name: "Lê Hoàng Đức", note: "Chưa mở bài", status: "Chưa nộp", tone: "idle" },
];

const TABS = [
  {
    id: "theo-doi",
    icon: ChartLine,
    label: <>Theo dõi<br />từng học sinh</>,
    panel: (
      <>
        <Copy soon title="Thấy em nào cần kéo lên trước ngày thi" points={["Band từng kỹ năng so với mục tiêu của em đó", "Cảnh báo khi sắp thi mà chưa đạt, hoặc bỏ bài", "Gửi lời nhắc thẳng tới tài khoản học sinh"]} />
        <picture className="lp-shot">
          <source media="(max-width: 760px)" srcSet={studentProfilePhone} width={780} height={1120} />
          <img src={studentProfile} width={1652} height={1000} loading="lazy" alt="Hồ sơ của Trần Gia Bảo: overall 6.0, mục tiêu 6.5, Writing 5.0 còn thiếu 1.0, thi sau 19 ngày, cần tập trung Writing" />
        </picture>
      </>
    ),
  },
  {
    id: "soan-de",
    icon: FileText,
    label: <>Soạn đề<br />Reading, Writing</>,
    panel: (
      <>
        <Copy title="Đề của bạn, theo đúng dạng câu IELTS" points={["Reading từ 1 đến 3 passage, chia nhóm câu có hướng dẫn", "Multiple Choice, True/False/Not Given, điền từ có giới hạn số từ", "Thiếu đáp án thì chưa cho xuất bản"]} />
        <div className="lp-card">
          <p className="lp-card-head"><span>Reading Mock 02</span><span className="lp-pill">Nháp</span></p>
          {DRAFT_GROUPS.map(({ range, type, missing }) => (
            <div className="lp-row" key={range}>
              <span><b>{range}</b><small>{type}</small></span>
              <span className={`lp-pill ${missing ? "lp-pill-wait" : "lp-pill-ok"}`}>{missing ?? "Đủ đáp án"}</span>
            </div>
          ))}
        </div>
      </>
    ),
  },
  {
    id: "giao-bai",
    icon: Send,
    label: <>Giao bài,<br />biết ai đã nộp</>,
    panel: (
      <>
        <Copy title="Biết ai đã nộp mà không cần hỏi" points={["Đặt giờ mở, deadline, thời lượng cho cả lớp", "Quá hạn là cổng làm bài tự đóng", "Reading nộp xong có điểm ngay"]} />
        <div className="lp-card">
          <p className="lp-card-head"><span>Reading Mock 01, hạn 02/12</span><small>12/18 đã nộp</small></p>
          {SUBMISSIONS.map(({ name, note, status, tone }) => (
            <div className="lp-row" key={name}>
              <span><b>{name}</b><small>{note}</small></span>
              <span className={`lp-pill lp-pill-${tone}`}>{status}</span>
            </div>
          ))}
        </div>
      </>
    ),
  },
  {
    id: "phong-thi",
    icon: Monitor,
    label: <>Phòng thi<br />như thi máy</>,
    panel: (
      <>
        <Copy title="Mất mạng giữa giờ, bài vẫn còn" points={["Bài đọc bên trái, câu hỏi bên phải", "Giờ thi do máy chủ tính, hết giờ tự nộp", "Tải lại trang vẫn còn nguyên câu trả lời"]}>
          <p>Đây là phòng thi thật thu nhỏ. Trả lời vài câu rồi tắt mạng ở góc phải để thử.</p>
        </Copy>
        <ExamRoomDemo />
      </>
    ),
  },
  {
    id: "cham-writing",
    icon: PenLine,
    label: <>Chấm Writing<br />4 tiêu chí</>,
    panel: (
      <>
        <Copy title="Chấm đủ 4 tiêu chí, khỏi tự tính band" points={["Bài làm và form chấm nằm cạnh nhau", "Nhận xét riêng cho từng tiêu chí", "Lưu nháp, công bố khi đã xong"]}>
          <p>Bấm cộng, trừ thử. Band tổng làm tròn theo quy tắc IELTS: 6.25 thành 6.5, 6.75 thành 7.0.</p>
        </Copy>
        <GradingDemo />
      </>
    ),
  },
];

// AC: AC5-US-AUTH-04, AC8-US-AUTH-04
export function FeatureTabs() {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  const select = (index: number) => {
    setActive(index);
    const tab = list.current?.children[index] as HTMLElement | undefined;
    tab?.focus({ preventScroll: true });
    // Trên điện thoại hàng tab cuộn ngang, đưa tab vừa chọn vào tầm nhìn.
    if (tab && list.current) list.current.scrollLeft = tab.offsetLeft - list.current.offsetLeft - 60;
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    select((active + step + TABS.length) % TABS.length);
  };

  return (
    <section className="lp-features lp-night" id="tinh-nang">
      <div className="lp-wrap">
        <h2>Theo sát từng em,<br />từ bài đầu tới ngày thi</h2>
        <div className="lp-tabs" role="tablist" aria-label="Tính năng" ref={list} onKeyDown={onKeyDown}>
          {TABS.map(({ id, icon: Icon, label }, index) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-controls={`panel-${id}`}
              aria-selected={index === active}
              tabIndex={index === active ? 0 : -1}
              onClick={() => select(index)}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
        {/* Giữ mọi panel trong DOM để phần dùng thử không mất trạng thái khi đổi tab. */}
        {TABS.map(({ id, panel }, index) => (
          <div className="lp-panel" key={id} role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={index !== active}>
            {panel}
          </div>
        ))}
      </div>
    </section>
  );
}
