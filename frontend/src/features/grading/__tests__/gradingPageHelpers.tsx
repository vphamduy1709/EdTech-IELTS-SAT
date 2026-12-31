import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, vi } from "vitest";
import { TeacherGradingPage } from "../TeacherGradingPage.tsx";

export const work = { attemptId: "a", prompt: "Discuss both views.", minWords: 250, essay: "", wordCount: 0, criteria: [], gradeStatus: null, overallBand: null };
export const response = (data: unknown) => Response.json({ data });
export const button = (name: string) => screen.getByRole("button", { name });

export function open(initial = response(work)) {
  const request = vi.fn().mockResolvedValueOnce(initial);
  vi.stubGlobal("fetch", request);
  render(<MemoryRouter initialEntries={["/a"]}>
    <Routes><Route path="/:attemptId" element={<TeacherGradingPage />} /></Routes>
  </MemoryRouter>);
  return request;
}

/** Dữ liệu và dọn dẹp dùng chung; gọi một lần ở đầu mỗi file test. */
export function setupGradingPageTest() {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
}
