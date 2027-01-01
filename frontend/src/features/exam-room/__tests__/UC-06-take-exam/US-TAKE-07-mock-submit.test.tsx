import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { ReadingExamRoom } from "../../ReadingExamRoom.tsx";
import { candidateName, setupMockRoomTest } from "../mockRoomHelpers.ts";

setupMockRoomTest();

describe("[UC-06][US-TAKE-07][FR-TAKE-08] hộp thoại nộp bài (dữ liệu mẫu)", () => {
  it("[TC-022][AC1-US-TAKE-07] states how many questions are unanswered and lets the student continue", () => {
    render(<MemoryRouter><ReadingExamRoom candidateName={candidateName} /></MemoryRouter>);
    fireEvent.click(within(screen.getByRole("group", { name: /^1 / })).getAllByRole("radio")[0]);
    fireEvent.click(within(screen.getByRole("group", { name: /^3 / })).getByRole("radio", { name: "Not Given" }));
    fireEvent.change(screen.getByRole("textbox", { name: /^5 / }), { target: { value: " herbs " } });
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("9 câu chưa trả lời");
    fireEvent.click(screen.getByRole("button", { name: "Làm tiếp" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
