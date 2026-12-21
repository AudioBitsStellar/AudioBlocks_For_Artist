import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import ArtistPage, { generateMetadata } from "@/app/artist/[handle]/page";
const mocks = vi.hoisted(() => ({
  fetch: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));
vi.mock("@/lib/publicArtistProfile", () => ({
  fetchPublicArtistProfile: mocks.fetch,
  displayNameFromHandle: (id: string) => id,
}));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
const params = Promise.resolve({ handle: "12345678-1234-1234-1234-123456789abc" });
beforeEach(() => vi.clearAllMocks());
describe("public artist server page", () => {
  it("returns 404 for an unknown artist in both page and metadata", async () => {
    mocks.fetch.mockResolvedValue({ status: "not-found" });
    await expect(ArtistPage({ params })).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(generateMetadata({ params })).rejects.toThrow("NEXT_NOT_FOUND");
  });
  it("renders private profiles without profile details or structured data", async () => {
    mocks.fetch.mockResolvedValue({ status: "private" });
    const { container } = render(await ArtistPage({ params }));
    expect(screen.getByRole("heading", { name: "Private artist profile" })).toBeInTheDocument();
    expect(container.querySelector('script[type="application/ld+json"]')).toBeNull();
    expect(await generateMetadata({ params })).toMatchObject({
      robots: { index: false, follow: false },
    });
  });
  it("uses backend title, bio and OG image for real metadata", async () => {
    mocks.fetch.mockResolvedValue({
      status: "ok",
      profile: {
        id: "artist",
        handle: "real-artist",
        name: "Real Artist",
        bio: "Actual artist biography",
        profileImage: "https://images.test/artist.png",
      },
    });
    const metadata = await generateMetadata({ params });
    expect(JSON.stringify(metadata.title)).toContain("Real Artist");
    expect(metadata.description).toContain("Actual artist biography");
    expect(JSON.stringify(metadata.openGraph)).toContain("https://images.test/artist.png");
  });

  it("renders the profile header, stats, genres and socials for a full ok profile", async () => {
    mocks.fetch.mockResolvedValue({
      status: "ok",
      profile: {
        id: "artist-1",
        handle: "real-artist",
        name: "Real Artist",
        bio: "Actual artist biography",
        profileImage: "https://images.test/artist.png",
        website: "realartist.com",
        twitter: "@realartist",
        genres: ["Pop", "Electronic"],
        songCount: 12,
        albumCount: 3,
        listenersCount: 4200,
        followersCount: 150,
        status: "verified",
      },
    });

    render(await ArtistPage({ params }));

    expect(screen.getByRole("heading", { name: /real artist/i })).toBeInTheDocument();
    expect(screen.getByText("@real-artist")).toBeInTheDocument();
    expect(screen.getByText("Actual artist biography")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Verified artist" })).toBeInTheDocument();

    expect(screen.getByText("Songs").closest("dt")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("4,200")).toBeInTheDocument();
    expect(screen.getByText("150")).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Genres" })).toBeInTheDocument();
    expect(screen.getByText("Pop")).toBeInTheDocument();
    expect(screen.getByText("Electronic")).toBeInTheDocument();

    const websiteLinks = screen.getAllByRole("link", { name: /website/i });
    expect(
      websiteLinks.some((link) => link.getAttribute("href") === "https://realartist.com")
    ).toBe(true);
  });

  it("renders empty-state cards when a fetched profile has zero tracks and followers", async () => {
    mocks.fetch.mockResolvedValue({
      status: "ok",
      profile: {
        id: "artist-2",
        handle: "new-artist",
        name: "New Artist",
        songCount: 0,
        followersCount: 0,
      },
    });

    render(await ArtistPage({ params }));

    expect(screen.getByText("No tracks yet")).toBeInTheDocument();
    expect(screen.getByText("No followers yet")).toBeInTheDocument();
  });

  it("has no critical axe violations on a fully populated profile", async () => {
    mocks.fetch.mockResolvedValue({
      status: "ok",
      profile: {
        id: "artist-1",
        handle: "real-artist",
        name: "Real Artist",
        bio: "Actual artist biography",
        website: "realartist.com",
        twitter: "@realartist",
        genres: ["Pop"],
        songCount: 12,
        albumCount: 3,
        status: "verified",
      },
    });

    const { container } = render(await ArtistPage({ params }));
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
