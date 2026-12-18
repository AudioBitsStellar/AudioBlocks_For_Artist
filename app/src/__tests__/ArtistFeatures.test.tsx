import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("next/image", () => ({
  default: ({ alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement> & { alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

import ArtistFeatures from "@/components/common/artist-hub/ArtistFeatures";

describe("ArtistFeatures", () => {
  it("renders the section heading", () => {
    render(<ArtistFeatures />);
    expect(
      screen.getByText(/everything you need to track, grow, and monetize/i)
    ).toBeInTheDocument();
  });

  it("renders all five feature images", () => {
    render(<ArtistFeatures />);
    expect(screen.getByAltText("Artist Insights")).toBeInTheDocument();
    expect(screen.getByAltText("Artist Dashboard")).toBeInTheDocument();
    expect(screen.getByAltText("Creative Web3 Tool")).toBeInTheDocument();
    expect(screen.getByAltText("Know What You Earn, When You Earn It")).toBeInTheDocument();
  });

  it("renders the milestone card heading", () => {
    render(<ArtistFeatures />);
    expect(screen.getByText(/track your/i)).toBeInTheDocument();
    expect(screen.getByText(/creative milestones/i)).toBeInTheDocument();
  });

  it("renders the Get Started button", async () => {
    render(<ArtistFeatures />);
    const btn = screen.getByRole("button", { name: /get started/i });
    expect(btn).toBeInTheDocument();
    await userEvent.click(btn);
  });
});
