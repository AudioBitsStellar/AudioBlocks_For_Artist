import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import LoyaltyRewardsTier from "@/components/shared/LoyaltyRewardsTier";
import en from "@/locales/en";
import type { FanLoyaltyProgram } from "@/types";

vi.mock("@/context/I18nContext", () => ({
  useI18n: () => ({ t: en, locale: "en", setLocale: vi.fn(), availableLocales: ["en", "es"] }),
}));

function buildProgram(overrides: Partial<FanLoyaltyProgram> = {}): FanLoyaltyProgram {
  return {
    fanId: "fan-1",
    artistId: "artist-1",
    currentTier: "silver",
    points: { current: 800, total: 800 },
    exclusiveContent: [],
    availableRewards: [],
    redeemedRewards: [],
    referralBonusPoints: 50,
    joinedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("LoyaltyRewardsTier", () => {
  it("renders nothing when there is no loyalty program", () => {
    const { container } = render(<LoyaltyRewardsTier loyaltyProgram={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the current tier, points and benefits", () => {
    render(<LoyaltyRewardsTier loyaltyProgram={buildProgram()} />);

    expect(screen.getByText("silver")).toBeInTheDocument();
    expect(screen.getByText(/800 \/ 1,499/)).toBeInTheDocument();
    expect(screen.getByText("Exclusive content")).toBeInTheDocument();
    expect(screen.getByText("15% bonus points")).toBeInTheDocument();
    expect(screen.getByText("Priority support")).toBeInTheDocument();
  });

  it("shows progress toward the next tier when one exists", () => {
    render(<LoyaltyRewardsTier loyaltyProgram={buildProgram()} />);
    expect(screen.getByText("Next: gold")).toBeInTheDocument();
  });

  it("hides the next-tier section at the highest tier", () => {
    render(
      <LoyaltyRewardsTier
        loyaltyProgram={buildProgram({
          currentTier: "platinum",
          points: { current: 9000, total: 9000 },
        })}
      />
    );
    expect(screen.queryByText(/^Next:/)).not.toBeInTheDocument();
  });

  it("respects a custom loyalty program configuration", () => {
    const customConfig = {
      pointsPerStream: 1,
      pointsPerPurchase: 10,
      pointsPerShare: 2,
      pointsPerReview: 5,
      pointsPerEvent: 15,
      referralBonusPoints: 50,
      tiers: [
        {
          tier: "bronze" as const,
          minPoints: 0,
          maxPoints: 99,
          benefits: ["Custom starter perk"],
          bonusMultiplier: 1,
          color: "#000000",
        },
      ],
    };
    render(<LoyaltyRewardsTier loyaltyProgram={buildProgram()} config={customConfig} />);
    expect(screen.getByText("Custom starter perk")).toBeInTheDocument();
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = render(<LoyaltyRewardsTier loyaltyProgram={buildProgram()} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
