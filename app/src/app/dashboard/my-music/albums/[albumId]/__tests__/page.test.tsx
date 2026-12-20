import { Suspense } from "react";
import { describe, it, expect, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import AlbumDetailPage from "../page";

vi.mock("@/components/PathBreadcrumb", () => ({
  default: () => <nav aria-label="Breadcrumb" />,
}));

async function renderWithParams(albumId: string) {
  let utils!: ReturnType<typeof render>;
  await act(async () => {
    utils = render(
      <Suspense fallback={<div>Loading...</div>}>
        <AlbumDetailPage params={Promise.resolve({ albumId })} />
      </Suspense>
    );
  });
  return utils;
}

describe("AlbumDetailPage", () => {
  it("renders the breadcrumb navigation", async () => {
    await renderWithParams("album-99");
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
  });

  it("renders the album label and the resolved albumId as the heading", async () => {
    await renderWithParams("album-99");
    expect(screen.getByText("Album")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "album-99" })).toBeInTheDocument();
  });

  it("renders a different albumId value correctly (edge case: special characters)", async () => {
    await renderWithParams("album with spaces & symbols!");
    expect(
      screen.getByRole("heading", { name: "album with spaces & symbols!" })
    ).toBeInTheDocument();
  });

  it("renders an empty-string albumId without crashing (edge case)", async () => {
    await renderWithParams("");
    expect(screen.getByText("Album")).toBeInTheDocument();
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = await renderWithParams("album-99");
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
