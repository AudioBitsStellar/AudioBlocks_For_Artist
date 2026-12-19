/**
 * Component tests for LoyaltyExclusiveContent (issue #946).
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { axe } from "vitest-axe";
import { I18nProvider } from "@/context/I18nContext";
import LoyaltyExclusiveContent from "@/components/shared/LoyaltyExclusiveContent";
import type { ExclusiveContent, FanLoyaltyProgram } from "@/types";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: (props: { alt: string; src: string }) => <img alt={props.alt} src={props.src} />,
}));

function renderWithI18n(ui: React.ReactElement) {
  return render(<I18nProvider>{ui}</I18nProvider>);
}

function makeContent(overrides: Partial<ExclusiveContent>): ExclusiveContent {
  return {
    id: "content-1",
    title: "Behind the Scenes",
    description: "Studio footage from the latest session.",
    type: "behind-the-scenes",
    unlockRequiredPoints: 0,
    isUnlocked: true,
    ...overrides,
  };
}

function makeProgram(overrides: Partial<FanLoyaltyProgram> = {}): FanLoyaltyProgram {
  return {
    fanId: "fan-1",
    artistId: "artist-1",
    currentTier: "bronze",
    points: { current: 100, total: 100 },
    exclusiveContent: [],
    availableRewards: [],
    redeemedRewards: [],
    referralBonusPoints: 0,
    joinedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe("LoyaltyExclusiveContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders nothing when there is no loyalty program", () => {
    const { container } = renderWithI18n(<LoyaltyExclusiveContent loyaltyProgram={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the empty state when there is no exclusive content", () => {
    renderWithI18n(<LoyaltyExclusiveContent loyaltyProgram={makeProgram()} />);
    expect(screen.getByText("Check back soon for exclusive content")).toBeInTheDocument();
  });

  it("lists unlocked content and triggers onAccess when clicked", () => {
    const onAccess = vi.fn();
    const content = makeContent({ id: "unlocked-1", isUnlocked: true });
    renderWithI18n(
      <LoyaltyExclusiveContent
        loyaltyProgram={makeProgram({ exclusiveContent: [content] })}
        onAccess={onAccess}
      />
    );

    expect(screen.getByText("Unlocked Content")).toBeInTheDocument();
    fireEvent.click(screen.getByText(content.title));
    expect(onAccess).toHaveBeenCalledWith("unlocked-1");
  });

  it("lists locked content showing points needed and disables unlock until reachable", () => {
    const onUnlock = vi.fn();
    const locked = makeContent({
      id: "locked-1",
      title: "Exclusive Remix",
      isUnlocked: false,
      unlockRequiredPoints: 500,
    });
    renderWithI18n(
      <LoyaltyExclusiveContent
        loyaltyProgram={makeProgram({
          points: { current: 100, total: 100 },
          exclusiveContent: [locked],
        })}
        onUnlock={onUnlock}
      />
    );

    expect(screen.getByText("Locked Content")).toBeInTheDocument();
    const unlockButton = screen.getByRole("button", { name: /\+400/ });
    expect(unlockButton).toBeDisabled();
    fireEvent.click(unlockButton);
    expect(onUnlock).not.toHaveBeenCalled();
  });

  it("enables the unlock action once enough points are available", () => {
    const onUnlock = vi.fn();
    const locked = makeContent({
      id: "locked-2",
      title: "Early Access Track",
      isUnlocked: false,
      unlockRequiredPoints: 50,
    });
    renderWithI18n(
      <LoyaltyExclusiveContent
        loyaltyProgram={makeProgram({
          points: { current: 100, total: 100 },
          exclusiveContent: [locked],
        })}
        onUnlock={onUnlock}
      />
    );

    const unlockButton = screen.getByRole("button", { name: "Unlock" });
    expect(unlockButton).not.toBeDisabled();
    fireEvent.click(unlockButton);
    expect(onUnlock).toHaveBeenCalledWith("locked-2");
  });

  it("has no accessibility violations with mixed unlocked and locked content", async () => {
    const program = makeProgram({
      exclusiveContent: [
        makeContent({ id: "a", isUnlocked: true }),
        makeContent({
          id: "b",
          isUnlocked: false,
          unlockRequiredPoints: 1000,
          title: "Locked Track",
        }),
      ],
    });
    const { container } = renderWithI18n(<LoyaltyExclusiveContent loyaltyProgram={program} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
