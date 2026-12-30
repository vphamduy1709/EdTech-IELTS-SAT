import { useLayoutEffect, useRef, useState } from "react";
import { Link, type To } from "react-router-dom";

const STEPS = [
  ["Tạo lớp, gửi mã", "Mỗi lớp có một mã 6 ký tự. Gửi mã vào nhóm Zalo, học sinh nhập mã là vào lớp."],
  ["Soạn đề, giao bài", "Chọn lớp, giờ mở, deadline và thời lượng. Cả lớp nhận bài cùng lúc."],
  ["Học sinh làm bài", "Các em vào phòng thi như thi máy. Bài tự lưu, hết giờ tự nộp."],
  ["Chấm và công bố", "Reading chấm tự động. Writing do bạn chấm theo TR, CC, LR, GRA rồi công bố."],
  ["Trả bài", "Học sinh xem sai câu nào, mỗi tiêu chí Writing được mấy điểm và vì sao."],
];
const LAST = STEPS.length - 1;
/** Chiều cao thanh đầu trang, khớp `--lp-top` trong landing.css. */
const TOP_BAR = 68;
/** Góc của bước đầu và bước cuối trên vòng cung, tính bằng độ. */
const FIRST_ANGLE = 170;
const LAST_ANGLE = 10;
const angleAt = (progress: number) => FIRST_ANGLE - progress * (FIRST_ANGLE - LAST_ANGLE);

interface Arc { cx: number; cy: number; rx: number; ry: number; top: number; small: boolean }

function arcFor(width: number, height: number, small: boolean): Arc {
  const rx = Math.max(0, small ? width / 2 - 26 : Math.min(width / 2 - 84, 540));
  const ry = Math.max(0, small ? rx : Math.min(rx, height - 162));
  const top = Math.max(small ? 48 : 52, (height - ry - (small ? 170 : 90)) * 0.42);
  return { cx: width / 2, cy: top + ry, rx, ry, top, small };
}

function pointAt({ cx, cy, rx, ry }: Arc, degrees: number, scale = 1) {
  const radians = (degrees * Math.PI) / 180;
  return { x: cx + rx * scale * Math.cos(radians), y: cy - ry * scale * Math.sin(radians) };
}

function arcPath(arc: Arc, to: number, scale = 1) {
  const from = pointAt(arc, 180, scale);
  const end = pointAt(arc, to, scale);
  return `M${from.x} ${from.y}A${arc.rx * scale} ${arc.ry * scale} 0 0 1 ${end.x} ${end.y}`;
}

/** Năm bước trên vòng cung; đường chạy theo vị trí cuộn trong `track`, phần `stage` dính lại khi cuộn. */
export function StepsArc({ registerTo }: { registerTo: To }) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [arc, setArc] = useState<Arc>(() => arcFor(0, 0, false));
  const [progress, setProgress] = useState(0);

  useLayoutEffect(() => {
    const onScroll = () => {
      if (!track.current || !stage.current) return;
      const box = track.current.getBoundingClientRect();
      const distance = box.height - stage.current.offsetHeight;
      setProgress(distance > 0 ? Math.min(1, Math.max(0, (TOP_BAR - box.top) / distance)) : 0);
    };
    const onResize = () => {
      if (stage.current) setArc(arcFor(stage.current.clientWidth, stage.current.clientHeight, window.innerWidth <= 760));
      onScroll();
    };
    onResize();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const goTo = (index: number) => {
    if (!track.current || !stage.current) return;
    const box = track.current.getBoundingClientRect();
    const distance = box.height - stage.current.offsetHeight;
    window.scrollTo({ top: window.scrollY + box.top - TOP_BAR + (distance * index) / LAST });
  };

  const active = Math.round(progress * LAST);
  const tip = pointAt(arc, angleAt(progress));

  return (
    <section className="lp-cycle" id="cac-buoc">
      <div className="lp-wrap lp-cycle-head">
        <h2>Một bài tập đi trọn một vòng</h2>
        <p>Cuộn xuống để đi qua từng bước, hoặc bấm vào bước bạn muốn xem.</p>
      </div>
      <div className="lp-track" ref={track}>
        <div className="lp-stage" ref={stage}>
          <svg aria-hidden="true">
            <defs>
              <linearGradient id="lp-dome-fill" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#eef2fb" />
                <stop offset=".55" stopColor="#eef2fb" />
                <stop offset="1" stopColor="#eef2fb" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path className="lp-dome" d={`${arcPath(arc, 0, arc.small ? 0.68 : 0.78)}Z`} />
            <path d={arcPath(arc, 0)} />
            <path className="lp-progress" d={arcPath(arc, angleAt(progress))} />
            <circle cx={tip.x} cy={tip.y} r="9" />
          </svg>
          <ol>
            {STEPS.map(([title], index) => {
              const { x, y } = pointAt(arc, angleAt(index / LAST));
              return (
                <li key={title} style={{ left: x, top: y }} className={index === active ? "lp-current" : index < active ? "lp-passed" : undefined}>
                  <button type="button" aria-label={`Bước ${index + 1}: ${title}`} aria-current={index === active ? "step" : undefined} onClick={() => goTo(index)}>
                    <b>{index + 1}</b><span>{title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="lp-step-text" style={{ top: arc.top + arc.ry * (arc.small ? 0.62 : 0.4) }}>
            {STEPS.map(([title, text], index) => (
              <div key={title} className={index === active ? "lp-shown" : undefined}>
                <b aria-hidden="true">{index + 1}</b><h3>{title}</h3><p>{text}</p>
              </div>
            ))}
            <Link className="lp-button lp-button-main" to={registerTo}>Tạo tài khoản giáo viên</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
