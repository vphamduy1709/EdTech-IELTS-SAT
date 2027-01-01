import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { WritingExamRoom } from "../../WritingExamRoom.tsx";
import { candidateName, setupMockRoomTest } from "../mockRoomHelpers.ts";

setupMockRoomTest();

describe("[UC-06][US-TAKE-03][FR-TAKE-05] phòng thi Writing và bộ đếm từ (dữ liệu mẫu)", () => {
  it("[TC-018][AC1-US-TAKE-03] counts words, warns below the minimum and confirms mock submission", () => {
    render(<MemoryRouter><WritingExamRoom candidateName={candidateName} /></MemoryRouter>);
    const editor = screen.getByRole("textbox", { name: "Bài luận của bạn" });
    const count = screen.getByRole("status", { name: "Số từ" });
    expect(count).toHaveTextContent("0 / 250 từ");
    fireEvent.change(editor, { target: { value: "  one\n two\tthree " } });
    expect(count).toHaveTextContent("3 / 250 từ");
    expect(count).toHaveTextContent("Còn thiếu 247 từ");
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "3");
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("3 / 250 từ");
    expect(screen.getByRole("dialog")).toHaveTextContent("chưa đạt số từ tối thiểu");
    fireEvent.click(screen.getByRole("button", { name: "Làm tiếp" }));
    expect(editor).toHaveValue("  one\n two\tthree ");
    fireEvent.change(editor, { target: { value: " \n\t " } });
    expect(count).toHaveTextContent("0 / 250 từ");
    fireEvent.click(screen.getByRole("button", { name: "Nộp bài" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Nộp bài" }));
    expect(screen.getByRole("heading", { name: "Đã nộp bài mô phỏng" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
