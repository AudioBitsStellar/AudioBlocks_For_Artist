import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { axe } from "vitest-axe";
import LoyaltyRewardsCatalog from "@/components/shared/LoyaltyRewardsCatalog";
import en from "@/locales/en";
import type { FanLoyaltyProgram, Reward } from "@/types";

vi.mock("@/context/I18nContext", () => ({
  useI18n: () => ({ t: en, locale: "en", setLocale: vi.fn(), availableLocales: ["en", "es"] }),
}));

function buildReward(overrides: Partial<Reward> = {}): Reward {
  return {
    id: "reward-1",
    name: "10% Off Merch",
    description: "Save on your next order",
    pointsCost: 100,
    category: "discount",
    isRedeemable: true,
    ...overrides,
  };
}

function buildProgram(overrides: Partial<FanLoyaltyProgram> = {}): FanLoyaltyProgram {
  return {
    fanId: "fan-1",
    artistId: "artist-1",
    currentTier: "silver",
    points: { current: 150, total: 150 },
    exclusiveContent: [],
    availableRewards: [],
    redeemedRewards: [],
    referralBonusPoints: 50,
    joinedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("LoyaltyRewardsCatalog", () => {
  it("renders nothing when there is no loyalty program", () => {
    const { container } = render(<LoyaltyRewardsCatalog loyaltyProgram={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows an empty state when there are no available rewards", () => {
    render(<LoyaltyRewardsCatalog loyaltyProgram={buildProgram({ availableRewards: [] })} />);
    expect(screen.getByText("No rewards available yet")).toBeInTheDocument();
  });

  it("lists available rewards sorted by points cost, cheapest first", () => {
    const expensive = buildReward({ id: "r-expensive", name: "VIP Meet & Greet", pointsCost: 500 });
    const cheap = buildReward({ id: "r-cheap", name: "Sticker Pack", pointsCost: 50 });
    render(
      <LoyaltyRewardsCatalog
        loyaltyProgram={buildProgram({ availableRewards: [expensive, cheap] })}
      />
    );

    const names = screen.getAllByRole("heading", { level: 4 }).map((el) => el.textContent);
    expect(names).toEqual(["Sticker Pack", "VIP Meet & Greet"]);
  });

  it("shows a redeem button for rewards the fan can afford", () => {
    const reward = buildReward({ pointsCost: 100 });
    render(
      <LoyaltyRewardsCatalog
        loyaltyProgram={buildProgram({
          points: { current: 200, total: 200 },
          availableRewards: [reward],
        })}
      />
    );
    expect(screen.getByRole("button", { name: /redeem/i })).toBeEnabled();
  });

  it("shows the points shortfall instead of a redeem button when unaffordable", () => {
    const reward = buildReward({ pointsCost: 500 });
    render(
      <LoyaltyRewardsCatalog
        loyaltyProgram={buildProgram({
          points: { current: 100, total: 100 },
          availableRewards: [reward],
        })}
      />
    );
    expect(screen.queryByRole("button", { name: /redeem/i })).not.toBeInTheDocument();
    expect(screen.getByText("+400")).toBeInTheDocument();
  });

  it("treats a reward marked isRedeemable: false as unaffordable even with enough points", () => {
    const reward = buildReward({ pointsCost: 10, isRedeemable: false });
    render(
      <LoyaltyRewardsCatalog
        loyaltyProgram={buildProgram({
          points: { current: 1000, total: 1000 },
          availableRewards: [reward],
        })}
      />
    );
    expect(screen.queryByRole("button", { name: /redeem/i })).not.toBeInTheDocument();
  });

  it("calls onRedeem with the reward id when a redeem button is clicked", () => {
    const onRedeem = vi.fn();
    const reward = buildReward({ id: "reward-42", pointsCost: 50 });
    render(
      <LoyaltyRewardsCatalog
        loyaltyProgram={buildProgram({
          points: { current: 100, total: 100 },
          availableRewards: [reward],
        })}
        onRedeem={onRedeem}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /redeem/i }));
    expect(onRedeem).toHaveBeenCalledWith("reward-42");
  });

  it("shows an expiration date when a reward has one", () => {
    const reward = buildReward({ expiresAt: "2026-12-31T00:00:00.000Z" });
    render(<LoyaltyRewardsCatalog loyaltyProgram={buildProgram({ availableRewards: [reward] })} />);
    expect(screen.getByText(/expires:/i)).toBeInTheDocument();
  });

  it("has no detectable accessibility violations", async () => {
    const reward = buildReward();
    const { container } = render(
      <LoyaltyRewardsCatalog loyaltyProgram={buildProgram({ availableRewards: [reward] })} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
