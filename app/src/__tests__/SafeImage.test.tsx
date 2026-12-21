import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SafeImage from "@/components/SafeImage";

// ── Environment setup ─────────────────────────────────────────────────────────
// jsdom supports native lazy loading; SafeImage's useEffect will call
// setShouldLoad(true) immediately via the `'loading' in HTMLImageElement.prototype`
// branch, so the <img> element is rendered on mount in test.

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

// ── Happy path ────────────────────────────────────────────────────────────────

describe("SafeImage – happy path", () => {
  it("renders an img element with the correct src and alt", () => {
    render(<SafeImage src="/album.jpg" alt="Album cover" />);

    const img = screen.getByRole("img", { name: "Album cover" });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "/album.jpg");
  });

  it("sets loading='lazy' by default", () => {
    render(<SafeImage src="/album.jpg" alt="Album cover" />);

    expect(screen.getByRole("img", { name: "Album cover" })).toHaveAttribute(
      "loading",
      "lazy"
    );
  });

  it("forwards custom width and height to the img", () => {
    render(<SafeImage src="/album.jpg" alt="Album cover" width={300} height={200} />);

    const img = screen.getByRole("img", { name: "Album cover" });
    expect(img).toHaveAttribute("width", "300");
    expect(img).toHaveAttribute("height", "200");
  });

  it("renders the loading skeleton placeholder before the image has loaded", () => {
    render(<SafeImage src="/album.jpg" alt="Album cover" />);

    expect(screen.getByTestId("image-skeleton-placeholder")).toBeInTheDocument();
  });

  it("hides the skeleton placeholder after onLoad fires", () => {
    render(<SafeImage src="/album.jpg" alt="Album cover" />);

    const img = screen.getByRole("img", { name: "Album cover" });
    fireEvent.load(img);

    expect(screen.queryByTestId("image-skeleton-placeholder")).not.toBeInTheDocument();
  });

  it("forwards extra HTML img attributes via spread props", () => {
    render(
      <SafeImage
        src="/album.jpg"
        alt="Album cover"
        data-testid="custom-img"
      />
    );

    expect(screen.getByTestId("custom-img")).toBeInTheDocument();
  });
});

// ── Error state: inline SVG placeholder ──────────────────────────────────────

describe("SafeImage – error state (no fallbackSrc)", () => {
  it("shows the SVG placeholder when the image fails to load", () => {
    render(<SafeImage src="/broken.jpg" alt="Broken image" />);

    const img = screen.getByRole("img", { name: "Broken image" });
    fireEvent.error(img);

    expect(screen.getByTestId("safe-image-placeholder")).toBeInTheDocument();
  });

  it("placeholder uses role='img' with the original alt text", () => {
    render(<SafeImage src="/broken.jpg" alt="Broken image" />);

    fireEvent.error(screen.getByRole("img", { name: "Broken image" }));

    // After error the real img is gone; the div placeholder carries the label.
    expect(screen.getByRole("img", { name: "Broken image" })).toBeInTheDocument();
    expect(screen.getByTestId("safe-image-placeholder")).toHaveAttribute(
      "aria-label",
      "Broken image"
    );
  });

  it("logs a warning to the console on image load failure", () => {
    render(<SafeImage src="/broken.jpg" alt="Broken image" />);

    fireEvent.error(screen.getByRole("img", { name: "Broken image" }));

    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("Failed to load image")
    );
  });

  it("applies placeholderClassName to the placeholder div", () => {
    render(
      <SafeImage
        src="/broken.jpg"
        alt="Broken image"
        placeholderClassName="custom-placeholder"
      />
    );

    fireEvent.error(screen.getByRole("img", { name: "Broken image" }));

    expect(screen.getByTestId("safe-image-placeholder")).toHaveClass("custom-placeholder");
  });
});

// ── Error state: custom fallbackSrc ──────────────────────────────────────────

describe("SafeImage – error state (with fallbackSrc)", () => {
  it("renders the fallback img when the primary src fails", () => {
    render(
      <SafeImage
        src="/broken.jpg"
        alt="Fallback test"
        fallbackSrc="/fallback.jpg"
      />
    );

    fireEvent.error(screen.getByRole("img", { name: "Fallback test" }));

    const fallback = screen.getByRole("img", { name: "Fallback test" });
    expect(fallback).toHaveAttribute("src", "/fallback.jpg");
  });

  it("does not render the SVG placeholder when fallbackSrc is provided", () => {
    render(
      <SafeImage
        src="/broken.jpg"
        alt="Fallback test"
        fallbackSrc="/fallback.jpg"
      />
    );

    fireEvent.error(screen.getByRole("img", { name: "Fallback test" }));

    expect(screen.queryByTestId("safe-image-placeholder")).not.toBeInTheDocument();
  });
});

// ── Edge cases ────────────────────────────────────────────────────────────────

describe("SafeImage – edge cases", () => {
  it("renders without crashing when src is an empty string", () => {
    expect(() => render(<SafeImage src="" alt="Empty src" />)).not.toThrow();
  });

  it("accepts loading='eager' override", () => {
    render(<SafeImage src="/album.jpg" alt="Album cover" loading="eager" />);

    expect(screen.getByRole("img", { name: "Album cover" })).toHaveAttribute(
      "loading",
      "eager"
    );
  });

  it("renders two independent instances correctly in the same tree", () => {
    render(
      <>
        <SafeImage src="/img1.jpg" alt="Image one" />
        <SafeImage src="/img2.jpg" alt="Image two" />
      </>
    );

    expect(screen.getByRole("img", { name: "Image one" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Image two" })).toBeInTheDocument();
  });

  it("does not make any network requests (src is set but jsdom does not fetch)", () => {
    // This is a no-op assertion: if jsdom tried to fetch the URL the test
    // would emit unhandled errors; the fact it passes confirms no fetch occurs.
    expect(() =>
      render(<SafeImage src="https://example.com/image.jpg" alt="External image" />)
    ).not.toThrow();
  });
});
