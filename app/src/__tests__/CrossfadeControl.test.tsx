import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CrossfadeControl } from "@/components/audio/CrossfadeControl";

/**
 * Component tests for CrossfadeControl (issue #914): the toggle and duration
 * presets drive the crossfade hook, presets stay hidden while disabled, and
 * both controls are reachable from the keyboard.
 */

const mocks = vi.hoisted(() => ({
  useCrossfade: vi.fn(),
  setCrossfadeEnabled: vi.fn(),
  setCrossfadeDuration: vi.fn(),
}));

vi.mock("@/hooks/useCrossfade", () => ({
  useCrossfade: mocks.useCrossfade,
}));

function setCrossfadeState(state: { crossfadeEnabled: boolean; crossfadeDuration?: number }) {
  mocks.useCrossfade.mockReturnValue({
    crossfadeEnabled: state.crossfadeEnabled,
    crossfadeDuration: state.crossfadeDuration ?? 0,
    isCrossfading: false,
    fadeOutVolume: 0,
    fadeInVolume: 0,
    startCrossfade: vi.fn(),
    cancelCrossfade: vi.fn(),
    setCrossfadeEnabled: mocks.setCrossfadeEnabled,
    setCrossfadeDuration: mocks.setCrossfadeDuration,
  });
}

describe("CrossfadeControl (#914)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hides the duration presets until crossfade is enabled", () => {
    setCrossfadeState({ crossfadeEnabled: false });
    render(<CrossfadeControl />);

    const toggle = screen.getByRole("checkbox", { name: "Crossfade" });
    expect(toggle).not.toBeChecked();
    expect(screen.queryByRole("button", { name: /second crossfade/i })).not.toBeInTheDocument();
    expect(screen.getByText("Crossfade")).toBeInTheDocument();
  });

  it("enables crossfade from the keyboard", async () => {
    const user = userEvent.setup();
    setCrossfadeState({ crossfadeEnabled: false });
    render(<CrossfadeControl />);

    const toggle = screen.getByRole("checkbox", { name: "Crossfade" });
    toggle.focus();
    await user.keyboard(" ");

    expect(mocks.setCrossfadeEnabled).toHaveBeenCalledWith(true);
  });

  it("shows the presets when enabled and applies a chosen duration", async () => {
    const user = userEvent.setup();
    setCrossfadeState({ crossfadeEnabled: true, crossfadeDuration: 2 });
    render(<CrossfadeControl />);

    expect(screen.getByRole("checkbox", { name: "Crossfade" })).toBeChecked();
    // The zero-duration preset is the edge of the preset range.
    expect(screen.getByRole("button", { name: "0 second crossfade" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "2 second crossfade" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "5 second crossfade" }));
    expect(mocks.setCrossfadeDuration).toHaveBeenCalledWith(5);
  });

  it("applies a preset duration with the keyboard alone", async () => {
    const user = userEvent.setup();
    setCrossfadeState({ crossfadeEnabled: true, crossfadeDuration: 1 });
    render(<CrossfadeControl />);

    await user.tab(); // checkbox
    await user.tab(); // first duration preset (0s)
    await user.keyboard("{Enter}");

    expect(mocks.setCrossfadeDuration).toHaveBeenCalledWith(0);
  });
});
