import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { VerifiedBadge } from "@/components/common/VerifiedBadge";

describe("VerifiedBadge", () => {
  it("renders the Verified label", () => {
    render(<VerifiedBadge />);
    expect(screen.getByRole("img", { name: /verified artist/i })).toBeInTheDocument();
    expect(screen.getByText("Verified")).toBeInTheDocument();
  });

  it("applies a custom className", () => {
    const { container } = render(<VerifiedBadge className="custom-class" />);
    expect(container.firstChild).toHaveClass("custom-class");
  });

  it("renders without a className prop (default empty string)", () => {
    expect(() => render(<VerifiedBadge />)).not.toThrow();
  });

  it("has accessible img role with correct aria-label", () => {
    render(<VerifiedBadge />);
    const badge = screen.getByRole("img");
    expect(badge).toHaveAttribute("aria-label", "Verified artist");
    expect(badge).toHaveAttribute("title", "Verified artist");
  });
});
