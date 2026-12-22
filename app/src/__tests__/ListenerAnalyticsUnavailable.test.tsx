import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ListenerAnalyticsUnavailable from "@/components/ListenerAnalyticsUnavailable";

// No external dependencies — component is fully static; no mocks needed.

// ── Happy path ────────────────────────────────────────────────────────────────

describe("ListenerAnalyticsUnavailable – happy path", () => {
  it("renders without crashing", () => {
    expect(() => render(<ListenerAnalyticsUnavailable />)).not.toThrow();
  });

  it("renders the primary unavailability message", () => {
    render(<ListenerAnalyticsUnavailable />);

    expect(
      screen.getByText(/listener analytics are not yet available/i)
    ).toBeInTheDocument();
  });

  it("renders the helper sub-text", () => {
    render(<ListenerAnalyticsUnavailable />);

    expect(
      screen.getByText(/start sharing your music/i)
    ).toBeInTheDocument();
  });

  it("exposes a status role with an accessible label", () => {
    render(<ListenerAnalyticsUnavailable />);

    const region = screen.getByRole("status", {
      name: /listener analytics unavailable/i,
    });
    expect(region).toBeInTheDocument();
  });
});

// ── Edge cases ────────────────────────────────────────────────────────────────

describe("ListenerAnalyticsUnavailable – edge cases", () => {
  it("renders correctly when mounted multiple times in the same tree", () => {
    render(
      <>
        <ListenerAnalyticsUnavailable />
        <ListenerAnalyticsUnavailable />
      </>
    );

    const instances = screen.getAllByRole("status", {
      name: /listener analytics unavailable/i,
    });
    expect(instances).toHaveLength(2);
  });

  it("contains no interactive elements (purely informational)", () => {
    const { container } = render(<ListenerAnalyticsUnavailable />);

    expect(container.querySelectorAll("button, a, input, select, textarea")).toHaveLength(0);
  });

  it("does not render any images or media", () => {
    const { container } = render(<ListenerAnalyticsUnavailable />);

    expect(container.querySelectorAll("img, video, audio, canvas, svg")).toHaveLength(0);
  });
});
