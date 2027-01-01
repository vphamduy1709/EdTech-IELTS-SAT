import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { ReadingExamRoom } from "../../ReadingExamRoom.tsx";
import { readingExam, writingExam } from "../../mockData.ts";
import { candidateName, setupMockRoomTest } from "../mockRoomHelpers.ts";

setupMockRoomTest();

describe("[UC-06][US-TAKE-02][FR-TAKE-02][FR-TAKE-03][FR-TAKE-10][NFR-SEC-02] phòng thi Reading (dữ liệu mẫu)", () => {
  /** Mở phòng mẫu và trả lời câu 1, 3, 5 (trắc nghiệm, TFNG, điền từ). */
  function answerThree() {
    render(<MemoryRouter><ReadingExamRoom candidateName={candidateName} /></MemoryRouter>);
    fireEvent.click(within(screen.getByRole("group", { name: /^1 / })).getAllByRole("radio")[0]);
    fireEvent.click(within(screen.getByRole("group", { name: /^3 / })).getByRole("radio", { name: "Not Given" }));
    fireEvent.change(screen.getByRole("textbox", { name: /^5 / }), { target: { value: " herbs " } });
    return within(screen.getByRole("navigation", { name: "Điều hướng câu hỏi" }));
  }

  it("[TC-168][AC2-US-TAKE-02] shows answered, marked and unanswered questions differently and toggles review", () => {
    const nav = answerThree();
    fireEvent.click(screen.getByRole("button", { name: "Đánh dấu xem lại câu 2", exact: true }));
    expect(nav.getByRole("button", { name: "Câu 1, đã trả lời" })).toBeInTheDocument();
    expect(nav.getByRole("button", { name: "Câu 2, chưa trả lời, đánh dấu xem lại" })).toBeInTheDocument();
    expect(nav.getByRole("button", { name: "Câu 4, chưa trả lời" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Đánh dấu xem lại câu 1", exact: true }));
    expect(nav.getByRole("button", { name: "Câu 1, đã trả lời, đánh dấu xem lại" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Bỏ đánh dấu xem lại câu 1", exact: true }));
    expect(nav.getByRole("button", { name: "Câu 1, đã trả lời" })).toBeInTheDocument();
  });

  it("[TC-169][AC2-US-TAKE-02] jumps to the chosen question and keeps the answers when switching parts", () => {
    const nav = answerThree();
    const secondPart = screen.getByRole("tab", { name: /Part 2/ });
    fireEvent.click(secondPart);
    expect(secondPart).toHaveAttribute("aria-selected", "true");
    expect(nav.getByRole("button", { name: "Câu 7, chưa trả lời" })).toHaveAttribute("aria-current", "true");
    expect(within(screen.getByRole("group", { name: /^7 / })).getByRole("radio", { name: "Yes" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Part 1/ }));
    fireEvent.click(nav.getByRole("button", { name: "Câu 5, đã trả lời" }));
    expect(screen.getByRole("textbox", { name: /^5 / })).toHaveValue(" herbs ");
  });

  it("[TECH] exposes only student-facing question fields in the mock data", () => {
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
