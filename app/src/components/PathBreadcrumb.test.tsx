import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import PathBreadcrumb from "./PathBreadcrumb";

const { usePathname } = vi.hoisted(() => ({ usePathname: vi.fn() }));

vi.mock("next/navigation", () => ({ usePathname }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("PathBreadcrumb", () => {
  it("renders decoded labels, linked ancestors, and the current page", async () => {
    usePathname.mockReturnValue("/dashboard/my%20music/tracks/track-one");
    const user = userEvent.setup();

    render(<PathBreadcrumb />);

    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: "My Music" })).toHaveAttribute(
      "href",
      "/dashboard/my%20music"
    );
    expect(screen.getByRole("link", { name: "Tracks" })).toHaveAttribute(
      "href",
      "/dashboard/my%20music/tracks"
    );
    expect(screen.getByText("Track One")).toHaveAttribute("aria-current", "page");

    await user.tab();
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "My Music" })).toHaveFocus();
  });

  it("renders an empty breadcrumb for the root path", () => {
    usePathname.mockReturnValue("/");

    render(<PathBreadcrumb />);

    expect(
      screen.getByRole("navigation", { name: "Breadcrumb" }).querySelector("ol")
    ).toBeEmptyDOMElement();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("surfaces malformed URI segments as a rendering error", () => {
    usePathname.mockReturnValue("/dashboard/%E0%A4%A");

    expect(() => render(<PathBreadcrumb />)).toThrow(URIError);
  });
});
