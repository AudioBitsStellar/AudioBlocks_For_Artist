import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import ArtistUpgrade from "@/components/common/artist-hub/ArtistUpgrade";

describe("ArtistUpgrade", () => {
  it("renders the upgrade heading", () => {
    render(<ArtistUpgrade />);
    expect(screen.getByText(/upgrade/i)).toBeInTheDocument();
    expect(screen.getByText(/with audioblocks/i)).toBeInTheDocument();
  });

  it("renders the subtitle copy", () => {
    render(<ArtistUpgrade />);
    expect(screen.getByText(/no more passive listening/i)).toBeInTheDocument();
  });

  it("renders both CTA buttons", () => {
    render(<ArtistUpgrade />);
    expect(screen.getByRole("button", { name: /claim your profile/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /join waitlist/i })).toBeInTheDocument();
  });

  it("renders without crashing when no props are passed", () => {
    expect(() => render(<ArtistUpgrade />)).not.toThrow();
  });
});
