import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { ContactFlow } from "./ContactFlow";

describe("ContactFlow", () => {
  it("renders the contact support ticket flow placeholder", () => {
    render(<ContactFlow />);

    expect(screen.getByText("Contact Support Ticket Flow")).toBeInTheDocument();
  });

  it("renders a single top-level element with no interactive controls", () => {
    const { container } = render(<ContactFlow />);

    expect(container.childElementCount).toBe(1);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
