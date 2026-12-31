import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { ReadingExamRoom } from "../../ReadingExamRoom.tsx";
import { readingExam, writingExam } from "../../mockData.ts";
import { candidateName, setupMockRoomTest } from "../mockRoomHelpers.ts";

setupMockRoomTest();

describe("[UC-06][US-TAKE-02][FR-TAKE-02][FR-TAKE-03][FR-TAKE-10][NFR-SEC-02] phòng thi Reading (dữ liệu mẫu)", () => {
  it("[AC2-US-TAKE-02][AC1-US-TAKE-07] renders the Reading question types, preserves answers and toggles review", () => {
    render(<MemoryRouter><ReadingExamRoom candidateName={candidateName} /></MemoryRouter>);
    fireEvent.click(within(screen.getByRole("group", { name: /^1 / })).getAllByRole("radio")[0]);
    fireEvent.click(within(screen.getByRole("group", { name: /^3 / })).getByRole("radio", { name: "Not Given" }));
    fireEvent.change(screen.getByRole("textbox", { name: /^5 / }), { target: { value: " herbs " } });
    const nav = screen.getByRole("navigation", { name: "Điều hướng câu hỏi" });
    fireEvent.click(screen.getByRole("button", { name: "Đánh dấu xem lại câu 1", exact: true }));
    expect(within(nav).getByRole("button", { name: "Câu 1, đã trả lời, đánh dấu xem lại" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Bỏ đánh dấu xem lại câu 1", exact: true }));
    expect(within(nav).getByRole("button", { name: "Câu 1, đã trả lời" })).toBeInTheDocument();
    const secondPart = screen.getByRole("tab", { name: /Part 2/ });
    fireEvent.click(secondPart);
    expect(secondPart).toHaveAttribute("aria-selected", "true");
    expect(within(nav).getByRole("button", { name: "Câu 7, chưa trả lời" })).toHaveAttribute("aria-current", "true");
    expect(within(screen.getByRole("group", { name: /^7 / })).getByRole("radio", { name: "Yes" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Part 1/ }));
    fireEvent.click(within(nav).getByRole("button", { name: "Câu 5, đã trả lời" }));
    expect(screen.getByRole("textbox", { name: /^5 / })).toHaveValue(" herbs ");
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("9 câu chưa trả lời");
    fireEvent.click(screen.getByRole("button", { name: "Làm tiếp" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("exposes only student-facing question fields in the mock data", () => {
    expect(readingExam.passages).toHaveLength(2);
    expect(writingExam.minWords).toBe(250);
    for (const passage of readingExam.passages) {
      for (const group of passage.groups) {
        for (const question of group.questions) {
          const fields = ["number", "prompt", "type"];
          if (question.type === "mcq_single") fields.push("options");
          if (question.type === "tfng") fields.push("variant");
          expect(Object.keys(question).sort()).toEqual(fields.sort());
        }
      }
    }
  });
});
