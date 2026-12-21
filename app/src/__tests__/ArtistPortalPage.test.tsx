import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import ArtistPortalPage, { metadata } from "@/app/artist-portal/page";

vi.mock("next/image", () => ({
  __esModule: true,
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

vi.mock("next/link", () => ({
  __esModule: true,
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

describe("ArtistPortalPage", () => {
  it("exports page metadata", () => {
    expect(metadata.title).toMatch(/artist portal/i);
    expect(metadata.description).toMatch(/mint music nfts/i);
  });

  it("renders the navbar, hero heading, features and footer", () => {
    render(<ArtistPortalPage />);

    expect(screen.getByRole("heading", { level: 1, name: /your rules/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /get started for free/i })).toHaveAttribute(
      "href",
      "/artist-portal/signup"
    );
    expect(screen.getByRole("link", { name: "For Artists" })).toHaveAttribute(
      "href",
      "/artist-portal"
    );
  });

  it("renders the main content landmark", () => {
    render(<ArtistPortalPage />);

    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });

  it("has no critical axe violations", async () => {
    const { container } = render(<ArtistPortalPage />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
