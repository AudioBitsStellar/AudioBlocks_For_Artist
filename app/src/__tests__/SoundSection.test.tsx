import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: (props: { alt: string; src: string }) => <img alt={props.alt} src={props.src} />,
}));

import SoundsSection from "@/components/common/home/SoundSection";

describe("SoundsSection", () => {
  it("renders the section heading and all three tabs", () => {
    render(<SoundsSection />);
    expect(screen.getByText(/Sounds/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "latest" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "trending" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "popular" })).toBeInTheDocument();
  });

  it("shows the latest tracks by default", () => {
    render(<SoundsSection />);
    expect(screen.getByRole("tab", { name: "latest" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByText("Echoes of the Soul")).toHaveLength(8);
    expect(screen.queryByText("Solar Flare")).not.toBeInTheDocument();
  });

  it("switches to the trending tracks when the Trending tab is clicked", () => {
    render(<SoundsSection />);
    fireEvent.mouseDown(screen.getByRole("tab", { name: "trending" }));

    expect(screen.getByRole("tab", { name: "trending" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByText("Solar Flare")).toHaveLength(8);
    expect(screen.queryByText("Echoes of the Soul")).not.toBeInTheDocument();
  });

  it("switches to the popular tracks when the Popular tab is clicked", () => {
    render(<SoundsSection />);
    fireEvent.mouseDown(screen.getByRole("tab", { name: "popular" }));

    expect(screen.getByRole("tab", { name: "popular" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByText("Golden Hour")).toHaveLength(8);
  });

  it("links the arrow button to a destination", () => {
    render(<SoundsSection />);
    expect(screen.getByRole("link")).toBeInTheDocument();
  });
});
