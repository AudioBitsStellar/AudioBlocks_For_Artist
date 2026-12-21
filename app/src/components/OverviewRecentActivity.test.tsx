import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import OverviewRecentActivity from "./OverviewRecentActivity";

const { useGetRecentActivity } = vi.hoisted(() => ({ useGetRecentActivity: vi.fn() }));

vi.mock("@/services/overviewService", () => ({
  default: vi.fn(() => ({ useGetRecentActivity })),
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("OverviewRecentActivity", () => {
  it("announces loading activity", () => {
    useGetRecentActivity.mockReturnValue({ data: undefined, isLoading: true, isError: false });

    render(<OverviewRecentActivity window="30d" />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading recent activity");
  });

  it("shows an error and retries when the button is activated from the keyboard", async () => {
    const refetch = vi.fn();
    useGetRecentActivity.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch,
    });
    const user = userEvent.setup();

    render(<OverviewRecentActivity window="7d" />);
    const retryButton = screen.getByRole("button", { name: "Retry activity" });

    expect(screen.getByText("Recent activity is unavailable.")).toBeInTheDocument();
    retryButton.focus();
    await user.keyboard("{Enter}");

    expect(refetch).toHaveBeenCalledOnce();
  });

  it("shows an empty state when the activity list is absent", () => {
    useGetRecentActivity.mockReturnValue({ data: undefined, isLoading: false, isError: false });

    render(<OverviewRecentActivity window="all-time" />);

    expect(screen.getByText("No activity in this period.")).toBeInTheDocument();
  });

  it("renders activity descriptions and their timestamps", () => {
    const createdAt = "2026-12-19T12:00:00.000Z";
    useGetRecentActivity.mockReturnValue({
      data: {
        data: [{ id: "activity-1", actionType: "track_published", createdAt }],
      },
      isLoading: false,
      isError: false,
    });

    const { container } = render(<OverviewRecentActivity window="90d" />);

    expect(screen.getByText("track published")).toBeInTheDocument();
    expect(container.querySelector("time")).toHaveAttribute("dateTime", createdAt);
    expect(container.querySelector("time")).not.toBeEmptyDOMElement();
  });
});
