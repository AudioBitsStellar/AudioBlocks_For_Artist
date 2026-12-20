import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ArtistPortalHero from "./ArtistPortalHero";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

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
  Music: () => null,
  Users: () => null,
  TrendingUp: () => null,
}));

describe("ArtistPortalHero", () => {
  it("renders the main heading", () => {
    render(<ArtistPortalHero />);

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toBeInTheDocument();
    expect(h1).toHaveTextContent(/your music/i);
    expect(h1).toHaveTextContent(/your rules/i);
  });

  it("renders the Artist Portal badge", () => {
    render(<ArtistPortalHero />);

    expect(screen.getByText("Artist Portal")).toBeInTheDocument();
  });

  it("renders the Get Started and Learn More links with correct hrefs", () => {
    render(<ArtistPortalHero />);

    const getStarted = screen.getByRole("link", { name: /get started for free/i });
    expect(getStarted).toHaveAttribute("href", "/artist-portal/signup");

    const learnMore = screen.getByRole("link", { name: /learn more/i });
    expect(learnMore).toHaveAttribute("href", "#features");
  });

  it("renders the three feature cards", () => {
    render(<ArtistPortalHero />);

    expect(screen.getByText("Mint Music NFTs")).toBeInTheDocument();
    expect(screen.getByText("Engage Fans")).toBeInTheDocument();
    expect(screen.getByText("Earn More")).toBeInTheDocument();
  });

  it("renders the hero dashboard preview image", () => {
    render(<ArtistPortalHero />);

    expect(
      screen.getByRole("img", { name: "AudioBlocks Artist Dashboard Preview" })
    ).toBeInTheDocument();
  });

  it("renders the descriptive sub-heading paragraph", () => {
    render(<ArtistPortalHero />);

    expect(screen.getByText(/mint nfts.*fans.*royalties/i)).toBeInTheDocument();
  });
});
