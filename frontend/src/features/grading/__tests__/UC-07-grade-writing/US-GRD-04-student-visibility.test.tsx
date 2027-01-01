import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StudentResultPage } from "../../StudentResultPage.tsx";
import { result, setupResultPageTest } from "../resultPageHelpers.ts";

vi.mock("../../grading.api.ts", () => ({ getStudentResult: vi.fn(), getReadingReview: vi.fn() }));

setupResultPageTest();

describe("[UC-07][US-GRD-04][FR-GRD-05] học sinh xem điểm Writing", () => {
  it("[TC-029][AC1-US-GRD-04] shows pending without grades", async () => {
    result.mockResolvedValueOnce({ attemptId: "a", skill: "WRITING", status: "SUBMITTED" });
    render(<StudentResultPage attemptId="a" />);
    expect(await screen.findByText("Bài Writing đang chờ chấm")).toBeInTheDocument();
    expect(screen.queryByText("Band Writing")).not.toBeInTheDocument();
  });

  it("[TC-211][AC1-US-GRD-04] shows the published band and four criteria, also when switching from a pending attempt", async () => {
    result.mockResolvedValueOnce({ attemptId: "a", skill: "WRITING", status: "SUBMITTED" });
    const view = render(<StudentResultPage attemptId="a" />);
    await screen.findByText("Bài Writing đang chờ chấm");
    result.mockResolvedValueOnce({
      attemptId: "a",
      skill: "WRITING",
      status: "GRADED",
      band: 6.5,
      examTitle: "Writing Task 2",
      className: "IELTS 6.5",
      targetBand: 6.5,
      publishedCriteria: [
        { criterion: "TR", score: 6.5, comment: "TR note" },
        { criterion: "CC", score: 6.5, comment: "CC note" },
        { criterion: "LR", score: 6.5, comment: "LR note" },
        { criterion: "GRA", score: 6, comment: "GRA note" },
      ],
    });
    view.rerender(<StudentResultPage attemptId="b" />);
    expect(await screen.findByText("Band Writing")).toBeInTheDocument();
    for (const note of ["TR note", "CC note", "LR note", "GRA note"]) expect(screen.getByText(note)).toBeInTheDocument();
  });
});
