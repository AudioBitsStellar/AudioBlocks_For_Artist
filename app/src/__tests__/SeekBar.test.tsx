import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const mockDispatch = vi.fn();
const mockState = { isPlaying: false, seekPosition: 0, volume: 1 };

vi.mock("@/context/PlaybackContext", () => ({
  usePlayback: () => ({ state: mockState, dispatch: mockDispatch }),
}));

import { SeekBar } from "@/components/audio/SeekBar";

describe("SeekBar", () => {
  it("renders the seek bar container", () => {
    const { container } = render(<SeekBar />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it("dispatches SET_SEEK when clicked", () => {
    const { container } = render(<SeekBar />);
    const bar = container.firstChild as HTMLElement;

    Object.defineProperty(bar, "getBoundingClientRect", {
      value: () => ({ left: 0, width: 200 }),
    });

    fireEvent.mouseDown(bar, { clientX: 100 });
    expect(mockDispatch).toHaveBeenCalledWith({ type: "SET_SEEK", position: 50 });
  });

  it("clamps seek position to 0 on far-left click", () => {
    const { container } = render(<SeekBar />);
    const bar = container.firstChild as HTMLElement;

    Object.defineProperty(bar, "getBoundingClientRect", {
      value: () => ({ left: 100, width: 200 }),
    });

    fireEvent.mouseDown(bar, { clientX: 0 });
    expect(mockDispatch).toHaveBeenCalledWith({ type: "SET_SEEK", position: 0 });
  });

  it("clamps seek position to 100 on far-right click", () => {
    const { container } = render(<SeekBar />);
    const bar = container.firstChild as HTMLElement;

    Object.defineProperty(bar, "getBoundingClientRect", {
      value: () => ({ left: 0, width: 200 }),
    });

    fireEvent.mouseDown(bar, { clientX: 500 });
    expect(mockDispatch).toHaveBeenCalledWith({ type: "SET_SEEK", position: 100 });
  });
});
