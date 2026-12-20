import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ArtistPortalCTA from "./ArtistPortalCTA";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("lucide-react", () => ({
  ArrowRight: () => null,
  Sparkles: () => null,
}));

describe("ArtistPortalCTA", () => {
  it("renders the section heading", () => {
    render(<ArtistPortalCTA />);

    expect(
      screen.getByRole("heading", { level: 2, name: /transform your music career/i })
    ).toBeInTheDocument();
  });

  it("renders the artist count badge", () => {
    render(<ArtistPortalCTA />);

    expect(screen.getByText(/join 1000\+ artists/i)).toBeInTheDocument();
  });

  it("renders the Create Your Account link pointing to signup", () => {
    render(<ArtistPortalCTA />);

    const link = screen.getByRole("link", { name: /create your account/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/artist-portal/signup");
  });

  it("renders the Learn more about AudioBlocks link pointing to home", () => {
    render(<ArtistPortalCTA />);

    const link = screen.getByRole("link", { name: /learn more about audioblocks/i });
    expect(link).toHaveAttribute("href", "/");
  });

  it("renders the three value-prop bullets", () => {
    render(<ArtistPortalCTA />);

    expect(screen.getByText("Free to join")).toBeInTheDocument();
    expect(screen.getByText("No credit card required")).toBeInTheDocument();
    expect(screen.getByText("Start earning immediately")).toBeInTheDocument();
  });

  it("renders the sub-heading description paragraph", () => {
    render(<ArtistPortalCTA />);

    expect(screen.getByText(/sign up today.*minting.*earning.*blockchain/i)).toBeInTheDocument();
  });
});
