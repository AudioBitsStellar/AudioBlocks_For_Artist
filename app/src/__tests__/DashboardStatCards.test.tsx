import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import DashboardStatCards, { type StatCardData } from "@/components/DashboardStatCards";

// ── Happy path ────────────────────────────────────────────────────────────────

describe("DashboardStatCards – happy path", () => {
  const cards: StatCardData[] = [
    { title: "Total Streams", value: "24,500", change: 12, changeLabel: "vs last month" },
    { title: "Total Earnings", value: "$3,200", change: -4, changeLabel: "vs last month" },
    { title: "New Followers", value: "870", change: 0 },
    { title: "Albums Published", value: "5" },
  ];

  it("renders a card for every item in the array", () => {
    render(<DashboardStatCards cards={cards} />);

    expect(screen.getByRole("article", { name: /total streams/i })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: /total earnings/i })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: /new followers/i })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: /albums published/i })).toBeInTheDocument();
  });

  it("renders each card's value", () => {
    render(<DashboardStatCards cards={cards} />);

    expect(screen.getByText("24,500")).toBeInTheDocument();
    expect(screen.getByText("$3,200")).toBeInTheDocument();
    expect(screen.getByText("870")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("displays a positive trend with a '+' prefix and label", () => {
    render(<DashboardStatCards cards={[cards[0]]} />);

    expect(screen.getByText(/\+12%\s*vs last month/i)).toBeInTheDocument();
  });

  it("displays a negative trend without a '+' prefix", () => {
    render(<DashboardStatCards cards={[cards[1]]} />);

    expect(screen.getByText(/-4%\s*vs last month/i)).toBeInTheDocument();
  });

  it("renders no trend section when change is omitted", () => {
    render(<DashboardStatCards cards={[{ title: "Albums Published", value: "5" }]} />);

    // No percentage sign should appear.
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
  });

  it("wraps the grid in an accessible label", () => {
    render(<DashboardStatCards cards={cards} />);

    expect(
      screen.getByRole("group", { name: /dashboard statistics/i }) ??
        document.querySelector('[aria-label="Dashboard statistics"]')
    ).toBeTruthy();
  });
});

// ── Loading state ─────────────────────────────────────────────────────────────

describe("DashboardStatCards – loading state", () => {
  it("shows a loading skeleton when loading is true", () => {
    render(
      <DashboardStatCards cards={[{ title: "Total Streams", value: "", loading: true }]} />
    );

    const skeleton = screen.getByRole("status", { name: /loading stat/i });
    expect(skeleton).toBeInTheDocument();
    expect(skeleton).toHaveAttribute("aria-busy", "true");
  });

  it("does not render the card value while loading", () => {
    render(
      <DashboardStatCards cards={[{ title: "Total Streams", value: "999", loading: true }]} />
    );

    expect(screen.queryByText("999")).not.toBeInTheDocument();
  });
});

// ── Error state ───────────────────────────────────────────────────────────────

describe("DashboardStatCards – error state", () => {
  it("displays the error message inside an alert", () => {
    render(
      <DashboardStatCards
        cards={[
          {
            title: "Total Streams",
            value: "",
            error: "Failed to load streams",
          },
        ]}
      />
    );

    const alert = screen.getByRole("alert");
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveTextContent("Failed to load streams");
  });

  it("still renders the card title alongside the error", () => {
    render(
      <DashboardStatCards
        cards={[{ title: "Total Streams", value: "", error: "Network error" }]}
      />
    );

    expect(screen.getByText("Total Streams")).toBeInTheDocument();
    expect(screen.getByText("Network error")).toBeInTheDocument();
  });
});

// ── Empty / edge cases ────────────────────────────────────────────────────────

describe("DashboardStatCards – empty / edge cases", () => {
  it("renders an empty-state message when given an empty array", () => {
    render(<DashboardStatCards cards={[]} />);

    expect(screen.getByRole("status")).toHaveTextContent(/no stats available/i);
  });

  it("handles a single card without crashing", () => {
    render(
      <DashboardStatCards cards={[{ title: "Solo Metric", value: "1" }]} />
    );

    expect(screen.getByRole("article", { name: /solo metric/i })).toBeInTheDocument();
  });

  it("renders all cards in a mixed loading / loaded / error array", () => {
    render(
      <DashboardStatCards
        cards={[
          { title: "Card A", value: "10" },
          { title: "Card B", value: "", loading: true },
          { title: "Card C", value: "", error: "Oops" },
        ]}
      />
    );

    expect(screen.getByRole("article", { name: /card a/i })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: /loading stat/i })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
