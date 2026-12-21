// Component tests for ProcessingTracksPanel (#940).
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";

const { mockSongs, mockDismiss, mockRecheck } = vi.hoisted(() => ({
  mockSongs: vi.fn(),
  mockDismiss: vi.fn(),
  mockRecheck: vi.fn(),
}));

vi.mock("@/context/SongProcessingContext", () => ({
  useSongProcessing: () => ({ songs: mockSongs(), dismiss: mockDismiss, recheck: mockRecheck }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import ProcessingTracksPanel from "@/components/musicUpload/ProcessingTracksPanel";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ProcessingTracksPanel", () => {
  it("renders nothing when there are no tracked songs", () => {
    mockSongs.mockReturnValue([]);
    const { container } = render(<ProcessingTracksPanel />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists processing, ready and stalled songs with their status text", () => {
    mockSongs.mockReturnValue([
      { songId: "a", title: "Song A", status: "processing" },
      { songId: "b", title: "Song B", status: "ready" },
      { songId: "c", title: "Song C", status: "stalled" },
    ]);
    render(<ProcessingTracksPanel />);
    expect(screen.getByText(/converting it for streaming/i)).toBeInTheDocument();
    expect(screen.getByText(/ready — you can now mint/i)).toBeInTheDocument();
    expect(screen.getByText(/taking longer than usual/i)).toBeInTheDocument();
  });

  it("lets the artist recheck a stalled song and dismiss a finished one", () => {
    mockSongs.mockReturnValue([
      { songId: "a", title: "Song A", status: "stalled" },
      { songId: "b", title: "Song B", status: "ready" },
    ]);
    render(<ProcessingTracksPanel />);
    fireEvent.click(screen.getByRole("button", { name: /check again/i }));
    expect(mockRecheck).toHaveBeenCalledWith("a");
    fireEvent.click(screen.getByRole("button", { name: /dismiss song b/i }));
    expect(mockDismiss).toHaveBeenCalledWith("b");
  });

  it("shows the failure reason and a re-upload link for a failed song", () => {
    mockSongs.mockReturnValue([
      { songId: "a", title: "Song A", status: "failed", errorReason: "bad-format" },
    ]);
    render(<ProcessingTracksPanel />);
    expect(screen.getByRole("link", { name: /re-upload/i })).toHaveAttribute(
      "href",
      "/dashboard/upload-music",
    );
  });
});
