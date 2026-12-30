import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../../../App.tsx";

const HEADLINE = "Giao đề, thi thử và chấm IELTS ở cùng một nơi";

function open(path: string) {
  window.history.pushState({}, "", path);
  render(<App />);
}

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("[FR-AUTH-04][TC-067] landing page with the auth dialog", () => {
  it.each(["Đăng nhập", "Tạo tài khoản"])("[AC-015-01] opens the %s form over the same page with the first field focused", (name) => {
    open("/");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(within(screen.getByRole("banner")).getByRole("link", { name }));

    const dialog = screen.getByRole("dialog", { name });
    expect(within(dialog).getAllByRole("textbox")[0]).toHaveFocus();
    expect(screen.getByRole("heading", { name: HEADLINE })).toBeInTheDocument();
  });

  it("[AC-015-02] goes back to / when the dialog is closed", async () => {
    open("/login");
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));

    await waitFor(() => expect(window.location.pathname).toBe("/"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("[AC-015-03] preselects the teacher role from the teacher call to action and lets the guest change it", () => {
    open("/");
    fireEvent.click(screen.getAllByRole("link", { name: "Tạo tài khoản giáo viên" })[0]);

    expect(screen.getByRole("dialog", { name: "Tạo tài khoản" })).toBeInTheDocument();
    expect(screen.getByLabelText("Giáo viên")).toBeChecked();
    fireEvent.click(screen.getByLabelText("Học sinh"));
    expect(screen.getByLabelText("Học sinh")).toBeChecked();
  });

  it.each([["/login", "Đăng nhập"], ["/register", "Tạo tài khoản"]])("[AC-015-04] opens %s with its form over the landing page", (path, name) => {
    open(path);

    expect(screen.getByRole("dialog", { name })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: HEADLINE })).toBeInTheDocument();
  });

  it.each([["TEACHER", "/teacher/classes"], ["STUDENT", "/student"]])("[AC-015-05] sends a signed-in %s from / to the role home", async (role, home) => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: [], pagination: { page: 1, pageSize: 10, total: 0 } }), { status: 200, headers: { "Content-Type": "application/json" } })));
    window.localStorage.setItem("edtech.auth.user", JSON.stringify({ id: "u1", fullName: "Cô Lan", email: "lan@demo.com", role, organizationId: "org-1", timezone: "Asia/Ho_Chi_Minh" }));
    open("/");

    await waitFor(() => expect(window.location.pathname).toBe(home));
    expect(screen.queryByRole("heading", { name: HEADLINE })).not.toBeInTheDocument();
  });
});

describe("[FR-AUTH-04][TC-068] signing in again from the exam room", () => {
  it("[AC-015-06] keeps the exam return path when switching forms and reopening the dialog", async () => {
    const query = "?reauth=1&next=%2Fstudent%2Fassignments%2Fa1%2Fexam";
    open(`/login${query}`);
    const dialog = screen.getByRole("dialog");

    fireEvent.click(within(dialog).getByRole("link", { name: "Tạo tài khoản" }));
    expect(window.location.search).toBe(query);
    fireEvent.click(within(dialog).getByRole("link", { name: "Đăng nhập" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Đóng" }));
    await waitFor(() => expect(window.location.pathname).toBe("/"));
    fireEvent.click(within(screen.getByRole("banner")).getByRole("link", { name: "Đăng nhập" }));

    expect(window.location.pathname + window.location.search).toBe(`/login${query}`);
  });
});

describe("[FR-AUTH-04][TC-069] the page only promises what the app does (D-19)", () => {
  it("[AC-015-08] marks every picture of an unbuilt screen as coming soon", () => {
    open("/");

    const hero = screen.getByRole("figure");
    expect(within(hero).getByText("Sắp có")).toBeInTheDocument();
    expect(within(hero).getAllByRole("img")).toHaveLength(2);
    const tracking = screen.getByRole("tabpanel", { name: /Theo dõi/ });
    expect(within(tracking).getByText("Sắp có")).toBeInTheDocument();
    // Ảnh chụp chỉ xuất hiện ở hai chỗ trên; thêm ảnh mới thì phải xem lại nhãn.
    expect(document.querySelectorAll(".lp img")).toHaveLength(3);
  });

  it("[AC-015-09] says nothing about AI suggestions, including in hidden tabs", () => {
    open("/");

    const alts = [...document.querySelectorAll("img")].map((image) => image.alt).join(" ");
    expect(`${document.body.textContent} ${alts}`).not.toMatch(/(?<!\p{L})AI(?!\p{L})/u);
  });
});

describe("landing page demos", () => {
  it("keeps offline answers in the exam room demo and reports them once back online", () => {
    open("/");
    fireEvent.click(screen.getByRole("tab", { name: /Phòng thi/ }));
    const network = screen.getByRole("switch");

    fireEvent.click(network);
    fireEvent.click(screen.getAllByRole("button", { name: "FALSE" })[0]);
    expect(screen.getByRole("status")).toHaveTextContent("1 câu đã lưu trên máy này");
    fireEvent.click(network);

    expect(screen.getByRole("status")).toHaveTextContent("Đã gửi 1 câu");
    expect(screen.getByText("Đã trả lời 1 trên 3 câu")).toBeInTheDocument();
  });

  it("rounds the demo overall band the IELTS way", () => {
    open("/");
    fireEvent.click(screen.getByRole("tab", { name: /Chấm Writing/ }));
    expect(screen.getByLabelText("Band tổng")).toHaveTextContent("6.5");

    fireEvent.click(screen.getByRole("button", { name: "Tăng GRA" }));
    fireEvent.click(screen.getByRole("button", { name: "Tăng GRA" }));
    // (6.5 + 7 + 6.5 + 7) / 4 = 6.75
    expect(screen.getByLabelText("Band tổng")).toHaveTextContent("7.0");
  });
});
