import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { work, response, button, open, setupGradingPageTest } from "../gradingPageHelpers.tsx";

setupGradingPageTest();

describe("[UC-07][US-GRD-03][FR-GRD-02][FR-GRD-03][FR-GRD-04] màn chấm Writing", () => {
  it.each([403, 404])("[TECH] reports inaccessible submissions (%i) and retries", async status => {
    open(Response.json({}, { status })).mockResolvedValueOnce(response(work));
    expect(await screen.findByRole("alert")).toHaveTextContent("không có quyền");
    fireEvent.click(button("Thử lại"));
    expect(await screen.findByText("Học sinh nộp bài trống.")).toBeVisible();
  });

  it("[TC-210][AC3-US-GRD-03] rejects bands outside 0–9 or off the 0.5 step", async () => {
    open();
    const input = await screen.findByLabelText("Điểm TR");
    for (const value of ["-1", "9.5", "6.25", "abc"]) {
      fireEvent.change(input, { target: { value } });
      expect(screen.getByRole("alert")).toHaveTextContent("bước 0,5");
      expect(button("Lưu nháp")).toBeDisabled();
    }
  });
});
