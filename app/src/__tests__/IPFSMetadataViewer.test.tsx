import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { IPFSMetadataViewer } from "@/components/common/IPFSMetadataViewer";

const mockMetadata = {
  name: "Test Track",
  description: "A test song",
  artist: "Test Artist",
  album: "Test Album",
  genre: "Afrobeats",
  duration: 183,
  attributes: [{ trait_type: "Mood", value: "Happy" }],
};

beforeEach(() => {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => mockMetadata,
  } as Response);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("IPFSMetadataViewer", () => {
  it("shows loading state initially", () => {
    render(<IPFSMetadataViewer cid="QmTest123" />);
    expect(screen.getByText(/loading ipfs metadata/i)).toBeInTheDocument();
  });

  it("renders formatted metadata after successful fetch", async () => {
    render(<IPFSMetadataViewer cid="QmTest123" />);
    await waitFor(() => expect(screen.getByText("Test Track")).toBeInTheDocument());
    expect(screen.getByText("Test Artist")).toBeInTheDocument();
    expect(screen.getByText("Test Album")).toBeInTheDocument();
    expect(screen.getByText("Afrobeats")).toBeInTheDocument();
  });

  it("renders an error state when fetch fails", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("Network error"));
    render(<IPFSMetadataViewer cid="QmBad" />);
    await waitFor(() => expect(screen.getByText(/failed to load metadata/i)).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /retry/i })).toBeInTheDocument();
  });

  it("renders error when server returns non-ok status", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 404, statusText: "Not Found" } as Response);
    const onError = vi.fn();
    render(<IPFSMetadataViewer cid="QmNotFound" onError={onError} />);
    await waitFor(() => expect(screen.getByText(/failed to load metadata/i)).toBeInTheDocument());
    expect(onError).toHaveBeenCalled();
  });

  it("toggles between formatted and raw JSON views", async () => {
    render(<IPFSMetadataViewer cid="QmTest123" showRawJson />);
    await waitFor(() => screen.getByText("Test Track"));

    const rawBtn = screen.getByRole("button", { name: /raw json/i });
    await userEvent.click(rawBtn);
    expect(screen.getByRole("button", { name: /formatted/i })).toBeInTheDocument();
    expect(screen.getByText(/"name"/)).toBeInTheDocument();
  });

  it("renders an optional title prop above metadata", async () => {
    render(<IPFSMetadataViewer cid="QmTest123" title="My Song" />);
    await waitFor(() => screen.getByText("My Song"));
    expect(screen.getByText("My Song")).toBeInTheDocument();
  });

  it("renders with an empty cid and shows error", async () => {
    render(<IPFSMetadataViewer cid="" />);
    await waitFor(() => expect(screen.getByText(/failed to load metadata/i)).toBeInTheDocument());
  });

  it("resolves ipfs:// protocol URLs", async () => {
    render(<IPFSMetadataViewer cid="ipfs://QmTest123" />);
    await waitFor(() => screen.getByText("Test Track"));
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("ipfs.io/ipfs/QmTest123"),
      expect.any(Object)
    );
  });
});
