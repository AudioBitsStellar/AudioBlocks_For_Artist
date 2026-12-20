import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/image", () => ({
  default: ({ alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement> & { alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

import Featured from "@/components/common/home/Featured";

describe("Featured", () => {
  it("renders the Key Features heading", () => {
    render(<Featured />);
    expect(screen.getByText(/key/i)).toBeInTheDocument();
    expect(screen.getByText(/features/i)).toBeInTheDocument();
  });

  it("renders all three feature card titles", () => {
    render(<Featured />);
    expect(screen.getByText("Stream and Earn")).toBeInTheDocument();
    expect(screen.getByText("Seamless Listening Platform")).toBeInTheDocument();
    expect(screen.getByText("NFT Music Marketplace")).toBeInTheDocument();
  });

  it("renders all three feature card images", () => {
    render(<Featured />);
    const images = screen.getAllByRole("img");
    expect(images.length).toBeGreaterThanOrEqual(3);
  });

  it("renders feature descriptions", () => {
    render(<Featured />);
    expect(screen.getByText(/turn your playlists to earn rewards/i)).toBeInTheDocument();
  });
});
