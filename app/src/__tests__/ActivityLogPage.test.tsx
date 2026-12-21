import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import ActivityLogPage from "@/app/dashboard/activity-log/page";

describe("ActivityLogPage", () => {
  it("renders the page heading and description", () => {
    render(<ActivityLogPage />);

    expect(screen.getByRole("heading", { name: /activity log/i })).toBeInTheDocument();
    expect(
      screen.getByText("Track all recent actions and history on your artist account.")
    ).toBeInTheDocument();
  });

  it("renders every activity entry with its title, description and date", () => {
    render(<ActivityLogPage />);

    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(4);

    expect(screen.getByText("New Track Uploaded")).toBeInTheDocument();
    expect(screen.getByText("Uploaded 'Summer Vibes.wav'")).toBeInTheDocument();
    expect(screen.getByText("2 hours ago")).toBeInTheDocument();

    expect(screen.getByText("Profile Updated")).toBeInTheDocument();
    expect(screen.getByText("Settings Changed")).toBeInTheDocument();
    expect(screen.getByText("New Login")).toBeInTheDocument();
  });

  it("has no critical axe violations", async () => {
    const { container } = render(<ActivityLogPage />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
