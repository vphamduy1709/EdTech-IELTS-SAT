import { useRef, useState, type CSSProperties, type ReactNode } from "react";

const MIN_SHARE = 25;
const MAX_SHARE = 100 - MIN_SHARE;

interface SplitPaneProps {
  left: ReactNode;
  right: ReactNode;
  leftLabel: string;
  rightLabel: string;
}

// AC: AC1-US-TAKE-02
export function SplitPane({ left, right, leftLabel, rightLabel }: SplitPaneProps) {
  const container = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; offset: number } | null>(null);
  const [share, setShare] = useState(50);

  function resize(next: number) {
    setShare(Math.round(Math.min(MAX_SHARE, Math.max(MIN_SHARE, next))));
  }

  return (
    <div className="exam-split" ref={container} style={{ "--exam-left-share": share / 100 } as CSSProperties}>
      <section className="exam-panel" aria-label={leftLabel} tabIndex={0}>{left}</section>
      <div
        className="exam-divider"
        role="separator"
        tabIndex={0}
        aria-label="Đổi độ rộng hai khung"
        aria-orientation="vertical"
        aria-valuemin={MIN_SHARE}
        aria-valuemax={MAX_SHARE}
        aria-valuenow={share}
        onPointerDown={(event) => {
          if (event.button !== 0 || drag.current) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          drag.current = { pointerId: event.pointerId, offset: event.clientX - bounds.left };
          event.currentTarget.setPointerCapture(event.pointerId);
          event.currentTarget.focus();
        }}
        onPointerMove={(event) => {
          if (drag.current?.pointerId !== event.pointerId || !container.current) return;
          const { left, width } = container.current.getBoundingClientRect();
          const usableWidth = width - event.currentTarget.offsetWidth;
          if (usableWidth > 0) resize((event.clientX - left - drag.current.offset) * 100 / usableWidth);
        }}
        onLostPointerCapture={(event) => {
          if (drag.current?.pointerId === event.pointerId) drag.current = null;
        }}
        onKeyDown={(event) => {
          const next = { ArrowLeft: share - 2, ArrowRight: share + 2, Home: MIN_SHARE, End: MAX_SHARE };
          if (!Object.hasOwn(next, event.key)) return;
          event.preventDefault();
          resize(next[event.key as keyof typeof next]);
        }}
      >
        <span aria-hidden="true" />
      </div>
      <section className="exam-panel" aria-label={rightLabel} tabIndex={0}>{right}</section>
    </div>
  );
}
