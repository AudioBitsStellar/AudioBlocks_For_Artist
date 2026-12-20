import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const mockDispatch = vi.fn();
const mockState = { isPlaying: false, seekPosition: 0, volume: 0.8 };

vi.mock("@/context/PlaybackContext", () => ({
  usePlayback: () => ({ state: mockState, dispatch: mockDispatch }),
}));

import { VolumeSlider } from "@/components/audio/VolumeSlider";

describe("VolumeSlider", () => {
  it("renders with correct ARIA attributes", () => {
    render(<VolumeSlider />);
    const slider = screen.getByRole("slider", { name: /volume/i });
    expect(slider).toBeInTheDocument();
    expect(slider).toHaveAttribute("aria-valuemin", "0");
    expect(slider).toHaveAttribute("aria-valuemax", "100");
    expect(slider).toHaveAttribute("aria-valuenow", "80");
  });

  it("dispatches SET_VOLUME when clicked", () => {
    const { container } = render(<VolumeSlider />);
    const slider = container.firstChild as HTMLElement;

    Object.defineProperty(slider, "getBoundingClientRect", {
      value: () => ({ left: 0, width: 100 }),
    });

    fireEvent.mouseDown(slider, { clientX: 50 });
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({ type: "SET_VOLUME", volume: expect.any(Number) })
    );
  });

  it("clamps volume to 0 when clicking left of the bar", () => {
    const { container } = render(<VolumeSlider />);
    const slider = container.firstChild as HTMLElement;

    Object.defineProperty(slider, "getBoundingClientRect", {
      value: () => ({ left: 100, width: 100 }),
    });

    fireEvent.mouseDown(slider, { clientX: 0 });
    expect(mockDispatch).toHaveBeenCalledWith({ type: "SET_VOLUME", volume: 0 });
  });

  it("clamps volume to 1 when clicking right of the bar", () => {
    const { container } = render(<VolumeSlider />);
    const slider = container.firstChild as HTMLElement;

    Object.defineProperty(slider, "getBoundingClientRect", {
      value: () => ({ left: 0, width: 100 }),
    });

    fireEvent.mouseDown(slider, { clientX: 999 });
    expect(mockDispatch).toHaveBeenCalledWith({ type: "SET_VOLUME", volume: 1 });
  });
});
