import { describe, expect, it } from "vitest";
import {
  CLS_BUDGET, LCP_BUDGET_MS, INP_BUDGET_MS, TTFB_BUDGET_MS, budgetFor, withinBudget,
} from "@/lib/performanceBudgets";

describe("performance budgets", () => {
  it("pins the documented thresholds including legacy FID", () => {
    expect([CLS_BUDGET, LCP_BUDGET_MS, INP_BUDGET_MS, TTFB_BUDGET_MS]).toEqual([0.1, 2500, 200, 800]);
    expect(budgetFor("CLS")).toBe(0.1);
    expect(budgetFor("LCP")).toBe(2500);
    expect(budgetFor("INP")).toBe(200);
    expect(budgetFor("FID")).toBe(200);
    expect(budgetFor("TTFB")).toBe(800);
  });

  it.each([["CLS", 0.1], ["LCP", 2500], ["INP", 200], ["FID", 200], ["TTFB", 800]] as const)(
    "enforces the inclusive boundary for %s", (name, limit) => {
      expect(withinBudget(name, limit - 0.001)).toBe(true);
      expect(withinBudget(name, limit)).toBe(true);
      expect(withinBudget(name, limit + 0.001)).toBe(false);
      expect(withinBudget(name, Number.NaN)).toBe(false);
      expect(withinBudget(name, Number.POSITIVE_INFINITY)).toBe(false);
    },
  );

  it("does not judge unknown metrics, including case variants", () => {
    for (const name of ["FCP", "", "lcp"]) {
      expect(budgetFor(name)).toBeUndefined();
      expect(withinBudget(name, 1e9)).toBe(true);
    }
  });
});
