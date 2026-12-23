import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccessibilityStatement from "@/components/AccessibilityStatement";

describe("AccessibilityStatement", () => {
  it("renders the conformance target, heading hierarchy and accessibility measures", () => {
    render(<AccessibilityStatement />);
    expect(screen.getByRole("heading", { level: 1, name: "Accessibility Statement" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Conformance Status" })).toBeInTheDocument();
    expect(screen.getByText(/Target Standard.*WCAG.*Level AA/)).toBeInTheDocument();
    for (const name of ["Keyboard Operability", "Screen Reader Optimization", "Color Contrast & Motion", "Focus Management"]) {
      expect(screen.getByRole("heading", { level: 3, name })).toBeInTheDocument();
    }
  });

  it("provides descriptive, keyboard-reachable contact and release-note links", async () => {
    const user = userEvent.setup();
    render(<AccessibilityStatement />);
    const contact = screen.getByRole("link", { name: "accessibility@audioblocks.io" });
    const release = screen.getByRole("link", { name: "Release Notes" });
    expect(contact).toHaveAttribute("href", "mailto:accessibility@audioblocks.io?subject=Accessibility%20Feedback");
    expect(release).toHaveAttribute("href", "/dashboard/changelog");
    await user.tab();
    expect(contact).toHaveFocus();
    await user.tab();
    expect(release).toHaveFocus();
    await user.tab({ shift: true });
    expect(contact).toHaveFocus();
  });

  it("keeps the decorative icons hidden from assistive technology", () => {
    const { container } = render(<AccessibilityStatement />);
    const icons = container.querySelectorAll("svg");
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("region", { name: "Feedback & Accessibility Contact Route" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
