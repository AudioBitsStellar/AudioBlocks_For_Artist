import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

// The page loads the panel through next/dynamic, which can't resolve lazy
// imports synchronously in tests. The panel's own behaviour is covered by
// OnChainStatsPanel.test.tsx; here we only need to know the page renders it.
vi.mock("next/dynamic", () => ({
  default: () =>
    function OnChainStatsPanelStub() {
      return <div data-testid="onchain-stats-panel-stub" />;
    },
}));

import OnChainStatsPage, { metadata } from "@/app/dashboard/onchain-stats/page";

describe("OnChainStatsPage", () => {
  it("exports page metadata", () => {
    expect(metadata.title).toBe("On-Chain Activity | AudioBlocks");
    expect(metadata.description).toMatch(/stellar account/i);
  });

  it("renders the breadcrumb, heading and the stats panel", () => {
    render(<OnChainStatsPage />);

    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
      "href",
      "/dashboard/overview"
    );
    expect(screen.getByText("On-Chain", { selector: "span" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("heading", { name: /on-chain activity/i })).toBeInTheDocument();
    expect(screen.getByTestId("onchain-stats-panel-stub")).toBeInTheDocument();
  });

  it("has no critical axe violations", async () => {
    const { container } = render(<OnChainStatsPage />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
