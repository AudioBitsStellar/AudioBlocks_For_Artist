import { Suspense } from "react";
import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import EventDetailPage from "@/app/dashboard/events/[eventId]/page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/events/summer-launch",
}));

async function renderPage(eventId: string) {
  let result!: ReturnType<typeof render>;
  await act(async () => {
    result = render(
      <Suspense fallback={null}>
        <EventDetailPage params={Promise.resolve({ eventId })} />
      </Suspense>
    );
  });
  return result;
}

describe("EventDetailPage", () => {
  it("renders the breadcrumb navigation", async () => {
    await renderPage("summer-launch");

    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
  });

  it("renders the event id as the page heading", async () => {
    await renderPage("summer-launch");

    expect(screen.getByRole("heading", { name: "summer-launch" })).toBeInTheDocument();
    expect(screen.getByText("Event")).toBeInTheDocument();
  });

  it("renders a different event id passed through the route params", async () => {
    await renderPage("album-drop-2025");

    expect(screen.getByRole("heading", { name: "album-drop-2025" })).toBeInTheDocument();
  });

  it("has no critical axe violations", async () => {
    const { container } = await renderPage("summer-launch");

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
