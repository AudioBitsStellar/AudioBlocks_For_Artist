import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CrossfadeIndicator } from "@/components/audio/CrossfadeIndicator";

/**
 * Component tests for CrossfadeIndicator (issue #915): the idle state renders
 * nothing, an active crossfade exposes the outgoing/incoming volume bars, and
 * boundary volumes round to whole percentages.
 */

const mocks = vi.hoisted(() => ({
  useCrossfade: vi.fn(),
}));

vi.mock("@/hooks/useCrossfade", () => ({
  useCrossfade: mocks.useCrossfade,
}));

function setCrossfadeState(state: {
  isCrossfading: boolean;
  fadeOutVolume?: number;
  fadeInVolume?: number;
}) {
  mocks.useCrossfade.mockReturnValue({
    isCrossfading: state.isCrossfading,
    fadeOutVolume: state.fadeOutVolume ?? 0,
    fadeInVolume: state.fadeInVolume ?? 0,
    crossfadeEnabled: true,
    crossfadeDuration: 2,
    startCrossfade: vi.fn(),
    cancelCrossfade: vi.fn(),
    setCrossfadeEnabled: vi.fn(),
    setCrossfadeDuration: vi.fn(),
  });
}

describe("CrossfadeIndicator (#915)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders nothing while no crossfade is active", () => {
    setCrossfadeState({ isCrossfading: false });
    const { container } = render(<CrossfadeIndicator />);
    expect(container).toBeEmptyDOMElement();
  });

  it("announces the crossfade and exposes both volume bars", () => {
    setCrossfadeState({ isCrossfading: true, fadeOutVolume: 0.4, fadeInVolume: 0.6 });
    render(<CrossfadeIndicator />);

    expect(screen.getByLabelText("Crossfading between tracks")).toBeInTheDocument();
    expect(screen.getByLabelText("Outgoing track volume: 40%")).toBeInTheDocument();
    expect(screen.getByLabelText("Incoming track volume: 60%")).toBeInTheDocument();
    expect(screen.getByText("60%")).toBeInTheDocument();
  });

  it("rounds boundary volumes to whole percentages", () => {
    setCrossfadeState({ isCrossfading: true, fadeOutVolume: 1, fadeInVolume: 0.004 });
    render(<CrossfadeIndicator />);

    const outgoing = screen.getByLabelText("Outgoing track volume: 100%");
    const incoming = screen.getByLabelText("Incoming track volume: 0%");
    expect(outgoing).toHaveStyle({ width: "100%" });
    expect(incoming).toHaveStyle({ width: "0.4%" });
    expect(screen.getByText("0%")).toBeInTheDocument();
  });
});
