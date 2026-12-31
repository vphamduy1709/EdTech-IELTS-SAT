import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { work, response, button, open, setupGradingPageTest } from "../gradingPageHelpers.tsx";

setupGradingPageTest();

describe("[UC-07][US-GRD-03][FR-GRD-02][FR-GRD-03][FR-GRD-04] màn chấm Writing", () => {
  it.each([403, 404])("reports inaccessible submissions (%i) and retries", async status => {
    open(Response.json({}, { status })).mockResolvedValueOnce(response(work));
    expect(await screen.findByRole("alert")).toHaveTextContent("không có quyền");
    fireEvent.click(button("Thử lại"));
    expect(await screen.findByText("Học sinh nộp bài trống.")).toBeVisible();
  });

  it("shows the prompt and minimum words beside the essay", async () => {
    open(response({ ...work, essay: "One two three", wordCount: 3 }));
    const left = await screen.findByRole("region", { name: "Bài làm" });
    for (const text of ["Discuss both views.", "Tối thiểu 250 từ", "One two three", "3 từ"]) {
      expect(left).toHaveTextContent(text);
    }
  });
});
