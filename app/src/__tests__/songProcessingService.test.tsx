// Tests for songProcessingService (#985).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React, { useState } from "react";

const { mockGet } = vi.hoisted(() => ({ mockGet: vi.fn() }));

vi.mock("@/api/axios", () => ({
  createApiClient: vi.fn().mockResolvedValue({ get: mockGet }),
}));

import {
  describeProcessingError,
  fetchSongStatus,
  FIRST_POLL_DELAY_MS,
  MAX_POLL_DELAY_MS,
  nextPollDelay,
  POLL_WINDOW_MS,
  PROCESSING_STORAGE_KEY,
  readTrackedSongs,
  writeTrackedSongs,
  type TrackedSong,
} from "@/services/songProcessingService";
import { SONG_ENDPOINTS } from "@/api/api-endpoint";
import { createApiClient } from "@/api/axios";

const apiStatus = (status?: string, errorReason?: string | null) => ({
  data: { data: { status, errorReason } },
});

const tracked = (overrides: Partial<TrackedSong> = {}): TrackedSong => ({
  songId: "song-1",
  title: "Lagos Nights",
  startedAt: 1_700_000_000_000,
  status: "processing",
  ...overrides,
});

type CheckState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "processing" }
  | { kind: "ready" }
  | { kind: "failed"; message: string }
  | { kind: "error" };

// Minimal harness so the service is exercised through the UI.
function StatusChecker({ songId = "song-1" }: { songId?: string }) {
  const [state, setState] = useState<CheckState>({ kind: "idle" });

  async function check() {
    setState({ kind: "loading" });
    try {
      const result = await fetchSongStatus(songId);
      if (result.status === "failed") {
        setState({ kind: "failed", message: describeProcessingError(result.errorReason) });
      } else {
        setState({ kind: result.status });
      }
    } catch {
      setState({ kind: "error" });
    }
  }

  return (
    <div>
      <button type="button" onClick={check}>
        Check status
      </button>
      {state.kind === "idle" && <p>No status checked yet</p>}
      {state.kind === "loading" && <p role="status">Checking status...</p>}
      {state.kind === "processing" && <p role="status">Still processing</p>}
      {state.kind === "ready" && <p role="status">Ready to stream</p>}
      {state.kind === "failed" && <div role="alert">{state.message}</div>}
      {state.kind === "error" && <div role="alert">Could not reach the server</div>}
    </div>
  );
}

beforeEach(() => {
  mockGet.mockReset();
  vi.mocked(createApiClient).mockResolvedValue({ get: mockGet } as never);
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("constants", () => {
  it("exposes the polling and storage configuration", () => {
    expect(PROCESSING_STORAGE_KEY).toBe("audioblocks:song-processing:v1");
    expect(FIRST_POLL_DELAY_MS).toBe(5_000);
    expect(MAX_POLL_DELAY_MS).toBe(30_000);
    expect(POLL_WINDOW_MS).toBe(600_000);
  });
});

describe("nextPollDelay", () => {
  it("starts at the first delay and grows by 1.5x", () => {
    expect(nextPollDelay(0)).toBe(5_000);
    expect(nextPollDelay(1)).toBe(7_500);
    expect(nextPollDelay(2)).toBe(11_250);
    expect(nextPollDelay(3)).toBe(16_875);
  });

  it("caps at the maximum delay", () => {
    expect(nextPollDelay(5)).toBe(MAX_POLL_DELAY_MS);
    expect(nextPollDelay(100)).toBe(MAX_POLL_DELAY_MS);
  });

  it("treats negative attempts as the first attempt", () => {
    expect(nextPollDelay(-3)).toBe(FIRST_POLL_DELAY_MS);
  });
});

describe("fetchSongStatus", () => {
  it("requests the song endpoint and returns a ready status", async () => {
    mockGet.mockResolvedValue(apiStatus("ready"));
    await expect(fetchSongStatus("song-1")).resolves.toEqual({
      status: "ready",
      errorReason: null,
    });
    expect(mockGet).toHaveBeenCalledWith(SONG_ENDPOINTS.UPDATE("song-1"));
  });

  it("returns failed with the backend error reason", async () => {
    mockGet.mockResolvedValue(apiStatus("failed", "ffmpeg exited with code 1"));
    await expect(fetchSongStatus("song-1")).resolves.toEqual({
      status: "failed",
      errorReason: "ffmpeg exited with code 1",
    });
  });

  it("treats an unknown status as still processing", async () => {
    mockGet.mockResolvedValue(apiStatus("queued"));
    await expect(fetchSongStatus("song-1")).resolves.toEqual({
      status: "processing",
      errorReason: null,
    });
  });

  it("treats a missing payload as still processing", async () => {
    mockGet.mockResolvedValue({ data: {} });
    await expect(fetchSongStatus("song-1")).resolves.toEqual({
      status: "processing",
      errorReason: null,
    });
  });

  it("propagates network errors", async () => {
    mockGet.mockRejectedValue(new Error("Network Error"));
    await expect(fetchSongStatus("song-1")).rejects.toThrow("Network Error");
  });
});

describe("readTrackedSongs / writeTrackedSongs", () => {
  it("returns an empty list when nothing is stored", () => {
    expect(readTrackedSongs()).toEqual([]);
  });

  it("round-trips tracked songs", () => {
    const songs = [tracked(), tracked({ songId: "song-2", status: "stalled" })];
    writeTrackedSongs(songs);
    expect(readTrackedSongs()).toEqual(songs);
  });

  it("removes the key when writing an empty list", () => {
    writeTrackedSongs([tracked()]);
    writeTrackedSongs([]);
    expect(window.localStorage.getItem(PROCESSING_STORAGE_KEY)).toBeNull();
  });

  it("returns an empty list for malformed JSON", () => {
    window.localStorage.setItem(PROCESSING_STORAGE_KEY, "{not json");
    expect(readTrackedSongs()).toEqual([]);
  });

  it("returns an empty list when the stored value is not an array", () => {
    window.localStorage.setItem(PROCESSING_STORAGE_KEY, JSON.stringify({ songId: "x" }));
    expect(readTrackedSongs()).toEqual([]);
  });

  it("drops malformed entries and keeps valid ones", () => {
    window.localStorage.setItem(
      PROCESSING_STORAGE_KEY,
      JSON.stringify([
        tracked(),
        { songId: "bad-status", title: "x", startedAt: 1, status: "unknown" },
        { songId: 5, title: "x", startedAt: 1, status: "ready" },
        null,
        "string",
      ])
    );
    expect(readTrackedSongs()).toEqual([tracked()]);
  });

  it("does not throw when storage is full or blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(() => writeTrackedSongs([tracked()])).not.toThrow();
  });
});

describe("describeProcessingError", () => {
  it.each([
    ["ffmpeg exited with code 1", /convert your audio/],
    ["HLS transcode failed", /convert your audio/],
    ["IPFS pin failed: timeout", /track's details/],
    ["metadata upload rejected", /track's details/],
    ["Malware detected", /security scan/],
    ["request timed out", /took too long/],
    ["ECONNRESET", /took too long/],
  ])("maps %s to a friendly message", (reason, expected) => {
    expect(describeProcessingError(reason)).toMatch(expected);
  });

  it("is case-insensitive", () => {
    expect(describeProcessingError("FFMPEG CRASHED")).toMatch(/convert your audio/);
  });

  it("falls back to a generic message for null, undefined or unknown reasons", () => {
    const generic = /Something went wrong/;
    expect(describeProcessingError(null)).toMatch(generic);
    expect(describeProcessingError(undefined)).toMatch(generic);
    expect(describeProcessingError("¯\\_(ツ)_/¯")).toMatch(generic);
  });
});

describe("status checker UI (service integration)", () => {
  it("shows the empty state before any check", () => {
    render(<StatusChecker />);
    expect(screen.getByText("No status checked yet")).toBeTruthy();
    expect(mockGet).not.toHaveBeenCalled();
  });

  it("shows a loading state, then ready, via role queries", async () => {
    let resolve!: (value: unknown) => void;
    mockGet.mockReturnValue(new Promise((r) => (resolve = r)));
    render(<StatusChecker />);

    fireEvent.click(screen.getByRole("button", { name: "Check status" }));
    expect((await screen.findByRole("status")).textContent).toBe("Checking status...");

    resolve(apiStatus("ready"));
    expect((await screen.findByText("Ready to stream")).getAttribute("role")).toBe("status");
  });

  it("shows a friendly alert when processing failed", async () => {
    mockGet.mockResolvedValue(apiStatus("failed", "ffmpeg exited with code 1"));
    render(<StatusChecker />);

    fireEvent.click(screen.getByRole("button", { name: "Check status" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/convert your audio/);
    expect(alert.textContent).not.toMatch(/ffmpeg/);
  });

  it("shows an error alert when the request fails", async () => {
    mockGet.mockRejectedValue(new Error("Network Error"));
    render(<StatusChecker />);

    fireEvent.click(screen.getByRole("button", { name: "Check status" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Could not reach the server");
  });

  it("keeps an unrecognised status in the processing state", async () => {
    mockGet.mockResolvedValue(apiStatus("queued"));
    render(<StatusChecker />);

    fireEvent.click(screen.getByRole("button", { name: "Check status" }));
    expect(await screen.findByText("Still processing")).toBeTruthy();
  });

  it("is keyboard accessible: the trigger is a focusable native button", () => {
    render(<StatusChecker />);
    const button = screen.getByRole("button", { name: "Check status" });
    button.focus();
    expect(document.activeElement).toBe(button);
    expect(button.tagName).toBe("BUTTON");
    expect(button.getAttribute("type")).toBe("button");
  });
});
