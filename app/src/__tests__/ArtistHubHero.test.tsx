import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("next/image", () => ({
  default: ({ alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement> & { alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

const mockOpenChange = vi.fn();

vi.mock("@/components/common/modals/ClaimArtistNameModal", () => ({
  default: ({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) => {
    if (!open) return null;
    return (
      <div role="dialog">
        <button onClick={() => onOpenChange(false)}>Close</button>
      </div>
    );
  },
}));

beforeEach(() => {
  mockOpenChange.mockReset();
  vi.spyOn(window, "alert").mockImplementation(() => {});
});

import { ArtistHubHero } from "@/components/common/artist-hub/ArtistHubHero";

describe("ArtistHubHero", () => {
  it("renders the main heading", () => {
    render(<ArtistHubHero />);
    expect(screen.getByText(/monetize, grow & engage/i)).toBeInTheDocument();
  });

  it("renders both CTA buttons", () => {
    render(<ArtistHubHero />);
    expect(screen.getByRole("button", { name: /claim your profile/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /upload new track/i })).toBeInTheDocument();
  });

  it("opens the claim modal when Claim Your Profile is clicked", async () => {
    render(<ArtistHubHero />);
    await userEvent.click(screen.getByRole("button", { name: /claim your profile/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("fires alert when Upload New Track is clicked", async () => {
    render(<ArtistHubHero />);
    await userEvent.click(screen.getByRole("button", { name: /upload new track/i }));
    expect(window.alert).toHaveBeenCalled();
  });

  it("renders the hero image", () => {
    render(<ArtistHubHero />);
    expect(screen.getByAltText("Hero Image")).toBeInTheDocument();
  });
});
