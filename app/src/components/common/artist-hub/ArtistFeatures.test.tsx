import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import ArtistFeatures from "./ArtistFeatures";

vi.mock("next/image", () => ({
  __esModule: true,
  default: ({
    src,
    alt,
    className,
  }: {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    className?: string;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} />
  ),
}));

describe("ArtistFeatures", () => {
  it("renders the section heading, all four feature images, and the milestones card", () => {
    render(<ArtistFeatures />);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: /everything you need to track, grow, and monetize your music/i,
      })
    ).toBeInTheDocument();

    const expectedImages = [
      { alt: "Artist Insights", src: "/artist_hub/Artist_insight.svg" },
      { alt: "Artist Dashboard", src: "/artist_hub/Artist_dashboard.svg" },
      { alt: "Creative Web3 Tool", src: "/artist_hub/Web3_tools.svg" },
      { alt: "Know What You Earn, When You Earn It", src: "/artist_hub/Earn_it.svg" },
    ];

    const images = screen.getAllByRole("img");
    expect(images).toHaveLength(expectedImages.length);

    for (const { alt, src } of expectedImages) {
      const img = screen.getByRole("img", { name: alt });
      expect(img).toHaveAttribute("src", src);
    }

    expect(screen.getByRole("heading", { level: 3, name: /track your/i })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: /creative milestones/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/introducing the artist milestone system/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /get started/i })).toBeInTheDocument();
  });

  it("supports pointer click and keyboard focus/activation on the Get Started CTA", async () => {
    const user = userEvent.setup();
    render(<ArtistFeatures />);

    const cta = screen.getByRole("button", { name: /get started/i });
    expect(cta).toBeEnabled();

    await user.click(cta);
    expect(cta).toBeInTheDocument();

    cta.blur();
    expect(cta).not.toHaveFocus();

    await user.tab();
    expect(cta).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(cta).toHaveFocus();

    await user.keyboard(" ");
    expect(cta).toHaveFocus();
  });

  it("renders cleanly without props and has no axe accessibility violations", async () => {
    const { container } = render(<ArtistFeatures />);

    expect(container.querySelector("section")).not.toBeNull();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
