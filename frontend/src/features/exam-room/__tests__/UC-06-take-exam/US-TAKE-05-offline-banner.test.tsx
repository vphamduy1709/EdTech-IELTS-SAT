import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { ReadingExamRoom } from "../../ReadingExamRoom.tsx";
import { candidateName, setupMockRoomTest } from "../mockRoomHelpers.ts";

setupMockRoomTest();

describe("[UC-06][US-TAKE-05][FR-TAKE-06][NFR-REL-02] thanh báo mất mạng", () => {
  it("[TC-020][AC2-US-TAKE-05] shows the offline banner only while the browser reports an offline connection", () => {
    const online = vi.spyOn(window.navigator, "onLine", "get").mockReturnValue(true);
    render(<MemoryRouter><ReadingExamRoom candidateName={candidateName} /></MemoryRouter>);
    expect(screen.queryByText("Đang offline")).not.toBeInTheDocument();
    online.mockReturnValue(false);
    fireEvent(window, new Event("offline"));
    expect(screen.getByText("Đang offline").parentElement).toHaveTextContent("Bài làm được giữ trong phiên này");
    online.mockReturnValue(true);
    fireEvent(window, new Event("online"));
    expect(screen.queryByText("Đang offline")).not.toBeInTheDocument();
  });
});
