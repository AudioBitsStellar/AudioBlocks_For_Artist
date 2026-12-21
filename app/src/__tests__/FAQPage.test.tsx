/**
 * Component tests for FAQPage (issue #951).
 */

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { FAQPage } from "@/components/support/FAQPage";

describe("FAQPage", () => {
  it("renders the artist help/FAQ placeholder content", () => {
    render(<FAQPage />);
    expect(screen.getByText("Artist Help/FAQ Page")).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<FAQPage />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
