import { Suspense } from "react";
import { describe, it, expect, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import TrackDetailPage from "../page";

vi.mock("@/components/PathBreadcrumb", () => ({
  default: () => <nav aria-label="Breadcrumb" />,
}));

async function renderWithParams(trackId: string) {
  let utils!: ReturnType<typeof render>;
  await act(async () => {
    utils = render(
      <Suspense fallback={<div>Loading...</div>}>
        <TrackDetailPage params={Promise.resolve({ trackId })} />
      </Suspense>
    );
  });
  return utils;
}

describe("TrackDetailPage", () => {
  it("renders the breadcrumb navigation", async () => {
    await renderWithParams("track-42");
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
  });

  it("renders the track label and the resolved trackId as the heading", async () => {
    await renderWithParams("track-42");
    expect(screen.getByText("Track")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "track-42" })).toBeInTheDocument();
  });

  it("renders a different trackId value correctly (edge case: special characters)", async () => {
    await renderWithParams("track with spaces & symbols!");
    expect(
      screen.getByRole("heading", { name: "track with spaces & symbols!" })
    ).toBeInTheDocument();
  });

  it("renders an empty-string trackId without crashing (edge case)", async () => {
    await renderWithParams("");
    expect(screen.getByText("Track")).toBeInTheDocument();
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = await renderWithParams("track-42");
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
