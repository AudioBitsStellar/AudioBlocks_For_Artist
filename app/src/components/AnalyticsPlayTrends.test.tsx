import { axe } from "vitest-axe";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import AnalyticsPlayTrends from "./AnalyticsPlayTrends";

vi.mock("@/lib/analytics", () => ({
  analytics: {},
}));

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  LineChart: ({ data, children }: { data: unknown[]; children: React.ReactNode }) => (
    <div data-testid="line-chart" data-point-count={data.length}>
      {children}
    </div>
  ),
  Line: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
}));

const mockData = Array.from({ length: 90 }, (_, index) => ({
  date: `2026-01-${index + 1}`,
  plays: index * 10,
}));

describe("AnalyticsPlayTrends", () => {
  it("renders the Play Trends heading and period buttons", () => {
    render(<AnalyticsPlayTrends data={mockData} period="last30days" />);

    expect(screen.getByText("Play Trends")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View last 30 days" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View last 90 days" })).toBeInTheDocument();
  });

  it("renders the last 30 days by default", () => {
    render(<AnalyticsPlayTrends data={mockData} period="last30days" />);

    expect(screen.getByTestId("line-chart")).toHaveAttribute("data-point-count", "30");
  });

  it("renders all 90 days when the 90-day period is selected", () => {
    render(<AnalyticsPlayTrends data={mockData} period="last90days" />);

    expect(screen.getByTestId("line-chart")).toHaveAttribute("data-point-count", "90");
  });

  it("updates the selected period in uncontrolled mode", () => {
    render(<AnalyticsPlayTrends data={mockData} period="last30days" />);

    fireEvent.click(screen.getByRole("button", { name: "View last 90 days" }));

    expect(screen.getByRole("button", { name: "View last 90 days" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    expect(screen.getByTestId("line-chart")).toHaveAttribute("data-point-count", "90");
  });

  it("calls onPeriodChange in controlled mode", () => {
    const onPeriodChange = vi.fn();

    render(
      <AnalyticsPlayTrends data={mockData} period="last30days" onPeriodChange={onPeriodChange} />
    );

    fireEvent.click(screen.getByRole("button", { name: "View last 90 days" }));

    expect(onPeriodChange).toHaveBeenCalledWith("last90days");
  });

  it("does not update the selected period internally in controlled mode", () => {
    const onPeriodChange = vi.fn();

    render(
      <AnalyticsPlayTrends data={mockData} period="last30days" onPeriodChange={onPeriodChange} />
    );

    fireEvent.click(screen.getByRole("button", { name: "View last 90 days" }));

    expect(screen.getByRole("button", { name: "View last 30 days" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("supports keyboard activation with Enter", () => {
    const onPeriodChange = vi.fn();

    render(
      <AnalyticsPlayTrends data={mockData} period="last30days" onPeriodChange={onPeriodChange} />
    );

    fireEvent.keyDown(screen.getByRole("button", { name: "View last 90 days" }), { key: "Enter" });

    expect(onPeriodChange).toHaveBeenCalledWith("last90days");
  });

  it("supports keyboard activation with Space", () => {
    const onPeriodChange = vi.fn();

    render(
      <AnalyticsPlayTrends data={mockData} period="last30days" onPeriodChange={onPeriodChange} />
    );

    fireEvent.keyDown(screen.getByRole("button", { name: "View last 90 days" }), { key: " " });

    expect(onPeriodChange).toHaveBeenCalledWith("last90days");
  });

  it("renders an accessible chart region", () => {
    render(<AnalyticsPlayTrends data={mockData} period="last30days" />);

    expect(
      screen.getByRole("region", { name: "Play trends for last 30 days" })
    ).toBeInTheDocument();
  });

  it("handles empty data without crashing", () => {
    render(<AnalyticsPlayTrends data={[]} period="last30days" />);

    expect(screen.getByText("Play Trends")).toBeInTheDocument();
    expect(screen.getByTestId("line-chart")).toHaveAttribute("data-point-count", "0");
  });
});
it("has no accessibility violations", async () => {
  const { container } = render(<AnalyticsPlayTrends data={mockData} period="last30days" />);

  expect(await axe(container)).toHaveNoViolations();
});

it("renders the correct selected period accessibility state", () => {
  render(<AnalyticsPlayTrends data={mockData} period="last90days" />);

  expect(screen.getByRole("button", { name: "View last 90 days" })).toHaveAttribute(
    "aria-pressed",
    "true"
  );

  expect(screen.getByRole("button", { name: "View last 30 days" })).toHaveAttribute(
    "aria-pressed",
    "false"
  );
});

it("updates the chart region label when switching periods", () => {
  render(<AnalyticsPlayTrends data={mockData} period="last30days" />);

  fireEvent.click(screen.getByRole("button", { name: "View last 90 days" }));

  expect(screen.getByRole("region", { name: "Play trends for last 90 days" })).toBeInTheDocument();
});
