/**
 * Component tests for LoyaltyDashboard (issue #945).
 */

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { I18nProvider } from "@/context/I18nContext";
import LoyaltyDashboard from "@/components/shared/LoyaltyDashboard";
import type { FanLoyaltyProgram } from "@/types";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: (props: { alt: string; src: string }) => <img alt={props.alt} src={props.src} />,
}));

function renderWithI18n(ui: React.ReactElement) {
  return render(<I18nProvider>{ui}</I18nProvider>);
}

function makeProgram(overrides: Partial<FanLoyaltyProgram> = {}): FanLoyaltyProgram {
  return {
    fanId: "fan-1",
    artistId: "artist-1",
    currentTier: "silver",
    points: { current: 650, total: 900 },
    exclusiveContent: [
      {
        id: "content-1",
        title: "Acoustic Session",
        description: "Unplugged studio recording.",
        type: "video",
        unlockRequiredPoints: 0,
        isUnlocked: true,
      },
    ],
    availableRewards: [],
    redeemedRewards: [],
    referralBonusPoints: 0,
    joinedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe("LoyaltyDashboard", () => {
  it("shows a prompt to join when there is no loyalty program", () => {
    renderWithI18n(<LoyaltyDashboard loyaltyProgram={null} />);
    expect(
      screen.getByText("Join the loyalty program to start earning rewards")
    ).toBeInTheDocument();
  });

  it("renders the points summary once a loyalty program exists", () => {
    renderWithI18n(<LoyaltyDashboard loyaltyProgram={makeProgram()} />);

    expect(screen.getByText("Loyalty Program")).toBeInTheDocument();
    expect(screen.getByText("650")).toBeInTheDocument();
    expect(screen.getByText("900")).toBeInTheDocument();
  });

  it("renders the exclusive content section with child content", () => {
    renderWithI18n(<LoyaltyDashboard loyaltyProgram={makeProgram()} />);

    expect(screen.getByText("Exclusive Content")).toBeInTheDocument();
    expect(screen.getByText("Acoustic Session")).toBeInTheDocument();
  });

  it("has no accessibility violations when a loyalty program is present", async () => {
    const { container } = renderWithI18n(<LoyaltyDashboard loyaltyProgram={makeProgram()} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it("has no accessibility violations in the empty state", async () => {
    const { container } = renderWithI18n(<LoyaltyDashboard loyaltyProgram={null} />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
