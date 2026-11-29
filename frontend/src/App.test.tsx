import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App.tsx";

describe("App", () => {
  it("renders the platform heading", () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { name: "IELTS Test Prep Platform" }),
    ).toBeInTheDocument();
  });
});
