// Component tests for UploadedSongActions (#941).
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";

const { mockStatusOf, mockRecheck } = vi.hoisted(() => ({
  mockStatusOf: vi.fn(),
  mockRecheck: vi.fn(),
}));

vi.mock("@/context/SongProcessingContext", () => ({
  useSongProcessing: () => ({ statusOf: mockStatusOf, recheck: mockRecheck }),
}));
vi.mock("@/components/common/wallet/MintSongButton", () => ({
  default: ({ songId }: { songId: string }) => <button type="button">Mint {songId}</button>,
}));
vi.mock("@/components/common/wallet/TransferSongButton", () => ({
  default: () => <button type="button">Transfer</button>,
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import UploadedSongActions from "@/components/musicUpload/UploadedSongActions";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("UploadedSongActions", () => {
  it("shows a processing state with minting disabled when there is no tracked song", () => {
    mockStatusOf.mockReturnValue(undefined);
    render(<UploadedSongActions songId="song-1" />);
    expect(screen.getByRole("status")).toHaveTextContent(/processing/i);
    expect(screen.getByRole("button", { name: /mint on-chain/i })).toBeDisabled();
  });

  it("lets the artist recheck a stalled song", () => {
    mockStatusOf.mockReturnValue({ status: "stalled" });
    render(<UploadedSongActions songId="song-2" />);
    fireEvent.click(screen.getByRole("button", { name: /check again/i }));
    expect(mockRecheck).toHaveBeenCalledWith("song-2");
  });

  it("shows the error reason and a re-upload link when processing failed", () => {
    mockStatusOf.mockReturnValue({ status: "failed", errorReason: "bad-format" });
    render(<UploadedSongActions songId="song-3" />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /re-upload/i })).toHaveAttribute(
      "href",
      "/dashboard/upload-music",
    );
  });

  it("shows mint and transfer actions once the song is ready", () => {
    const onMintingChange = vi.fn();
    mockStatusOf.mockReturnValue({ status: "ready" });
    render(<UploadedSongActions songId="song-4" onMintingChange={onMintingChange} />);
    expect(screen.getByText("Mint song-4")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /transfer/i })).toBeInTheDocument();
  });
});
