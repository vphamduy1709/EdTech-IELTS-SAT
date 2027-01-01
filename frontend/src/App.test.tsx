import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "./App.tsx";
import { AppLayout } from "./components/AppLayout.tsx";
import { AuthProvider } from "./features/auth/AuthContext.tsx";

describe("App", () => {
  it("renders the landing page heading", () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { name: "Giao đề, thi thử và chấm IELTS ở cùng một nơi" }),
    ).toBeInTheDocument();
  });

  it("[TC-088][AC9-US-AUTH-04][FR-AUTH-04] uses one product name on the landing page and in the app menu", () => {
    const { unmount } = render(<App />);
    expect(within(screen.getByRole("banner")).getByText("IELTS Prep")).toBeInTheDocument();
    unmount();

    render(<MemoryRouter><AuthProvider><AppLayout title="Giáo viên">Nội dung</AppLayout></AuthProvider></MemoryRouter>);
    expect(within(screen.getByRole("complementary")).getByText("IELTS Prep")).toBeInTheDocument();
    expect(screen.queryByText(/IELTS & SAT/)).not.toBeInTheDocument();
  });
});
