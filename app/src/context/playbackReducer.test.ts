import { describe, expect, it } from "vitest";
import { initialPlaybackState, playbackReducer, type Track } from "./playbackReducer";

const firstTrack: Track = {
  id: "track-1",
  title: "Lagos Nights",
  artist: "AudioBlocks",
  src: "/audio/lagos-nights.mp3",
};

const secondTrack: Track = {
  id: "track-2",
  title: "Second Track",
  artist: "AudioBlocks",
  src: "/audio/second-track.mp3",
};

describe("playbackReducer", () => {
  it("starts with an empty, stopped player", () => {
    expect(initialPlaybackState).toMatchObject({
      currentTrack: null,
      isPlaying: false,
      playlist: [],
      error: null,
    });
  });

  it("plays a selected track and clears the previous error", () => {
    const state = playbackReducer(
      { ...initialPlaybackState, error: "Audio failed", seekPosition: 24 },
      { type: "PLAY_TRACK", track: firstTrack }
    );

    expect(state).toMatchObject({
      currentTrack: firstTrack,
      isPlaying: true,
      seekPosition: 0,
      error: null,
    });
  });

  it("keeps PLAY inert when no track is loaded", () => {
    expect(playbackReducer(initialPlaybackState, { type: "PLAY" })).toBe(initialPlaybackState);
  });

  it("clamps volume and crossfade duration to safe bounds", () => {
    const loud = playbackReducer(initialPlaybackState, { type: "SET_VOLUME", volume: 4 });
    const quiet = playbackReducer(initialPlaybackState, { type: "SET_VOLUME", volume: -1 });
    const longFade = playbackReducer(initialPlaybackState, {
      type: "SET_CROSSFADE_DURATION",
      duration: 99,
    });

    expect(loud.volume).toBe(1);
    expect(quiet.volume).toBe(0);
    expect(longFade.crossfadeDuration).toBe(12);
  });

  it("advances within the playlist but is a no-op at its edge", () => {
    const state = {
      ...initialPlaybackState,
      currentTrack: firstTrack,
      playlist: [firstTrack, secondTrack],
    };

    expect(playbackReducer(state, { type: "NEXT_TRACK" }).currentTrack).toEqual(secondTrack);
    const atEnd = { ...state, currentTrack: secondTrack };
    expect(playbackReducer(atEnd, { type: "NEXT_TRACK" })).toBe(atEnd);
  });
});
