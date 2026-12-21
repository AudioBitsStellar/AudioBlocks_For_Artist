import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const mockState = { isPlaying: false, seekPosition: 0, volume: 1 };
const mockDispatch = vi.fn();

vi.mock("@/context/PlaybackContext", () => ({
  usePlayback: () => ({ state: mockState, dispatch: mockDispatch }),
}));

vi.mock("@/hooks/useMultilingualMusic", () => ({
  useMultilingualMusic: () => ({
    locale: "en",
    getLocalizedText: (text: string) => text,
  }),
}));

import { LyricsDisplay } from "@/components/audio/LyricsDisplay";

const sampleLyrics = [
  { text: "Hello world", startTime: 0, endTime: 5 },
  { text: "Second line", startTime: 5, endTime: 10 },
  { text: "Third line", startTime: 10, endTime: 15 },
];

describe("LyricsDisplay", () => {
  it("renders all lyric lines", () => {
    render(<LyricsDisplay lyrics={sampleLyrics} />);
    expect(screen.getByText("Hello world")).toBeInTheDocument();
    expect(screen.getByText("Second line")).toBeInTheDocument();
    expect(screen.getByText("Third line")).toBeInTheDocument();
  });

  it("renders with no lyrics without crashing", () => {
    expect(() => render(<LyricsDisplay lyrics={[]} />)).not.toThrow();
  });

  it("highlights the first line by default (not playing)", () => {
    const { container } = render(<LyricsDisplay lyrics={sampleLyrics} />);
    const lines = container.querySelectorAll("div > div");
    expect(lines[0]).toHaveClass("text-[#D2045B]");
  });

  it("localizes lyric text via getLocalizedText", () => {
    render(<LyricsDisplay lyrics={[{ text: "Una cancion", startTime: 0, endTime: 5 }]} />);
    expect(screen.getByText("Una cancion")).toBeInTheDocument();
  });
});
