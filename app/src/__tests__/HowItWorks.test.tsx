import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import HowItWorks from "@/components/common/home/HowItWorks";

describe("HowItWorks", () => {
  it("renders the section heading", () => {
    render(<HowItWorks />);
    expect(screen.getByText(/how it/i)).toBeInTheDocument();
    expect(screen.getByText(/works/i)).toBeInTheDocument();
  });

  it("renders the Listeners card", () => {
    render(<HowItWorks />);
    expect(screen.getByText("Listeners")).toBeInTheDocument();
  });

  it("renders the Artists card", () => {
    render(<HowItWorks />);
    expect(screen.getByText("Artists")).toBeInTheDocument();
  });

  it("renders all listener feature titles", () => {
    render(<HowItWorks />);
    expect(screen.getByText("Discover New Music")).toBeInTheDocument();
    expect(screen.getByText("Stream Without Disruption")).toBeInTheDocument();
    expect(screen.getByText("Earn as You Listen")).toBeInTheDocument();
    expect(screen.getByText("Support Artists Directly")).toBeInTheDocument();
  });

  it("renders all artist feature titles", () => {
    render(<HowItWorks />);
    expect(screen.getByText("Upload and Share Your Music")).toBeInTheDocument();
    expect(screen.getByText("Earn with Every Stream")).toBeInTheDocument();
    expect(screen.getByText("Sell Digital Merch & NFTs")).toBeInTheDocument();
    expect(screen.getByText("Get Discovered & Funded")).toBeInTheDocument();
  });

  it("renders the artist learn-more button with accessible label", () => {
    render(<HowItWorks />);
    expect(screen.getByRole("button", { name: /learn more for artists/i })).toBeInTheDocument();
  });
});
