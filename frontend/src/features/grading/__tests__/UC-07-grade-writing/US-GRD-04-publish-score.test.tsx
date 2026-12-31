import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { work, response, button, open, setupGradingPageTest } from "../gradingPageHelpers.tsx";

setupGradingPageTest();

describe("[UC-07][US-GRD-04][FR-GRD-05] lưu nháp và công bố trên màn chấm", () => {
  it("[AC1-US-GRD-04][AC2-US-GRD-04] keeps partial feedback on failure and retries the full draft", async () => {
    const request = open();
    request.mockRejectedValueOnce(new Error())
      .mockResolvedValueOnce(response({ status: "DRAFT", overallBand: null,
        criteria: [{ criterion: "TR", score: 0, comment: "Note" }] }));
    const input = await screen.findByLabelText("Điểm TR");
    for (const value of ["-1", "9.5", "6.25", "abc"]) {
      fireEvent.change(input, { target: { value } });
      expect(screen.getByRole("alert")).toHaveTextContent("bước 0,5");
      expect(button("Lưu nháp")).toBeDisabled();
    }
    fireEvent.change(input, { target: { value: "0" } });
    const note = screen.getByLabelText("Nhận xét TR");
    fireEvent.change(note, { target: { value: "Note" } });
    expect(button("Công bố")).toBeDisabled();
    fireEvent.click(button("Lưu nháp"));
    expect(await screen.findByRole("alert")).toHaveTextContent("thử lại");
    expect(note).toHaveValue("Note");
    expect(input).toHaveValue("0");
    fireEvent.click(button("Lưu nháp"));
    expect(await screen.findByText("Đã lưu nháp")).toBeVisible();
    expect(JSON.parse(request.mock.calls.at(-1)![1].body).scores).toEqual([
      { criterion: "TR", score: 0, comment: "Note" },
      ...["CC", "LR", "GRA"].map(criterion => ({ criterion, score: null, comment: "" })),
    ]);
  });

  it("[AC1-US-GRD-04] requires confirmation, blocks repeated requests and locks only after server confirmation", async () => {
    const criteria = ["TR", "CC", "LR", "GRA"].map(criterion => ({ criterion, score: 9, comment: "" }));
    const pending = Promise.withResolvers<Response>();
    const request = open(response({ ...work, criteria })).mockReturnValueOnce(pending.promise);
    await screen.findByLabelText("Điểm GRA");
    const dialog = document.querySelector("dialog")!;
    dialog.showModal = () => { dialog.open = true; };
    dialog.close = () => { dialog.open = false; };
    fireEvent.click(button("Công bố"));
    fireEvent.click(button("Hủy"));
    expect(request).toHaveBeenCalledTimes(1);
    fireEvent.click(button("Công bố"));
    const confirm = button("Xác nhận công bố");
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    expect(request).toHaveBeenCalledTimes(2);
    expect(button("Công bố")).toBeDisabled();
    expect(screen.queryByText("Đã công bố")).toBeNull();
    pending.resolve(response({ status: "PUBLISHED", overallBand: 9, criteria }));
    expect(await screen.findByText("Đã công bố")).toBeVisible();
    expect(screen.getByLabelText("Nhận xét TR")).toBeDisabled();
    expect(screen.queryByText("Lưu nháp")).toBeNull();
  });
});
