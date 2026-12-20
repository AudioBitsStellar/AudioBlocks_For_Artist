import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SongProcessingProvider, useSongProcessing } from "./SongProcessingContext";

const mocks = vi.hoisted(() => ({
  fetchSongStatus: vi.fn(),
  readTrackedSongs: vi.fn(),
  writeTrackedSongs: vi.fn(),
  nextPollDelay: vi.fn(() => 5000),
}));

vi.mock("@/services/songProcessingService", () => ({
  fetchSongStatus: mocks.fetchSongStatus,
  nextPollDelay: mocks.nextPollDelay,
  POLL_WINDOW_MS: 600_000,
  readTrackedSongs: mocks.readTrackedSongs,
  writeTrackedSongs: mocks.writeTrackedSongs,
}));

function Consumer() {
  const { songs, track, dismiss, recheck, statusOf } = useSongProcessing();
  return (
    <div>
      <output aria-label="song count">{songs.length}</output>
      <output aria-label="song status">{statusOf("song-1")?.status ?? "none"}</output>
      <button type="button" onClick={() => track("song-1", "Lagos Nights")}>
        Track song
      </button>
      <button type="button" onClick={() => dismiss("song-1")}>
        Dismiss song
      </button>
      <button type="button" onClick={() => recheck("missing-song")}>
        Recheck missing song
      </button>
    </div>
  );
}

describe("SongProcessingProvider and useSongProcessing", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    mocks.readTrackedSongs.mockReturnValue([]);
    mocks.fetchSongStatus.mockResolvedValue({ status: "processing", errorReason: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts empty, tracks a song, and persists the processing state", () => {
    render(
      <SongProcessingProvider>
        <Consumer />
      </SongProcessingProvider>
    );

    expect(screen.getByLabelText("song count")).toHaveTextContent("0");
    fireEvent.click(screen.getByRole("button", { name: "Track song" }));

    expect(screen.getByLabelText("song count")).toHaveTextContent("1");
    expect(screen.getByLabelText("song status")).toHaveTextContent("processing");
    expect(mocks.writeTrackedSongs).toHaveBeenCalledWith([
      expect.objectContaining({ songId: "song-1", title: "Lagos Nights", status: "processing" }),
    ]);
  });

  it("restores stored songs and dismisses them without polling the network", () => {
    mocks.readTrackedSongs.mockReturnValue([
      { songId: "song-1", title: "Stored song", startedAt: 1, status: "ready" },
    ]);
    render(
      <SongProcessingProvider>
        <Consumer />
      </SongProcessingProvider>
    );

    expect(screen.getByLabelText("song count")).toHaveTextContent("1");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss song" }));
    fireEvent.click(screen.getByRole("button", { name: "Recheck missing song" }));

    expect(screen.getByLabelText("song count")).toHaveTextContent("0");
    expect(mocks.fetchSongStatus).not.toHaveBeenCalled();
    expect(mocks.writeTrackedSongs).toHaveBeenLastCalledWith([]);
  });
});
