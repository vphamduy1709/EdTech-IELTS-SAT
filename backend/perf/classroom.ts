import { channel } from "node:diagnostics_channel";
import { setTimeout as pause } from "node:timers/promises";

export const LOGIN_WINDOW_MS = 120_000;
export const READING_MS = 6_250;

// Aggregate concurrency over half-open intervals. No request headers or identities are retained.
function overlap(intervals: [number, number][]) {
  const edges = intervals.flatMap(([start, end]) => [[start, 1], [end, -1]]);
  edges.sort(([a, deltaA], [b, deltaB]) => a - b || deltaA - deltaB);
  let active = 0, peak = 0, peakMs = 0, last = 0;
  for (const [time, delta] of edges) {
    if (active === peak) peakMs += time - last;
    active += delta;
    if (active > peak) {
      peak = active;
      peakMs = 0;
    }
    last = time;
  }
  return { peak, peakMs };
}

export function classroomStats(students: number, rounds: number) {
  const start = performance.now();
  const slot = LOGIN_WINDOW_MS / students;
  const sent: number[] = [];
  const requests: [number, number][] = [];
  const sessions: [number, number][] = [];
  let completed = 0, results = 0;
  const headers = channel("undici:client:sendHeaders");
  function observe(message: unknown) {
    if ((message as { request: { path: string } }).request.path === "/api/v1/auth/login") {
      sent.push(performance.now() - start);
    }
  }
  headers.subscribe(observe);
  return {
    async waitForSlot(index: number) {
      // Absolute deadlines avoid drift and never depend on the preceding student's response.
      const deadline = start + index * slot;
      while (performance.now() < deadline) await pause(Math.max(1, deadline - performance.now()));
    },
    record(begin: number, end: number) {
      requests.push([begin, end]);
    },
    finish(firstOpen: number, successful: number) {
      sessions.push([firstOpen, performance.now()]);
      if (successful === rounds) completed++;
      results += successful;
    },
    close() {
      headers.unsubscribe(observe);
    },
    summary() {
      return { completed, results, sessions: overlap(sessions), requests: overlap(requests),
        durationMs: performance.now() - start, sent };
    },
  };
}
