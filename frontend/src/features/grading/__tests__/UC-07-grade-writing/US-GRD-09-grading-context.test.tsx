import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { work, response, open, setupGradingPageTest } from "../gradingPageHelpers.tsx";

setupGradingPageTest();

describe("[UC-07][US-GRD-09][FR-GRD-12] ngữ cảnh cạnh bài làm trên màn chấm", () => {
  it("[TC-056][AC1-US-GRD-09] shows the prompt and minimum words beside the essay", async () => {
    open(response({ ...work, essay: "One two three", wordCount: 3 }));
    const left = await screen.findByRole("region", { name: "Bài làm" });
    for (const text of ["Discuss both views.", "Tối thiểu 250 từ", "One two three", "3 từ"]) {
      expect(left).toHaveTextContent(text);
    }
  });
});
