import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const usePost = vi.fn();
const handleSuccess = vi.fn();
const handleError = vi.fn();

vi.mock("@/api/queryClient", () => ({
  usePost: (...args: unknown[]) => usePost(...args),
}));
vi.mock("@/hooks/useToastHandler", () => ({
  useHandleSuccess: () => handleSuccess,
  useHandleError: () => handleError,
}));

import {
  calculateRoyaltyShares,
  formatBasisPoints,
  useRoyaltyDistributionService,
  validateRoyaltyTotal,
  type PrepareRoyaltySplitRequest,
  type SubmitRoyaltySplitRequest,
  type UpdateRoyaltySplitRequest,
} from "./royaltyDistributionService";

type PostOptions = {
  onSuccess?: () => void;
  onError?: (e: Error) => void;
  requestBody?: (v: unknown) => unknown;
  requestHeaders?: (v: unknown) => Record<string, string>;
};
const lastOptions = () => usePost.mock.calls.at(-1)?.[1] as PostOptions;
const lastEndpoint = () => usePost.mock.calls.at(-1)?.[0] as string;

beforeEach(() => {
  usePost.mockReset().mockReturnValue({ mutate: vi.fn() });
  handleSuccess.mockReset();
  handleError.mockReset();
});

describe("useRoyaltyDistributionService", () => {
  const setup = () => renderHook(() => useRoyaltyDistributionService()).result.current;

  it("prepare split posts to the prepare endpoint and reports errors", () => {
    setup().usePrepareRoyaltySplit();
    expect(lastEndpoint()).toContain("prepare-royalty-split");
    lastOptions().onError?.(new Error("boom"));
    expect(handleError).toHaveBeenCalledWith("boom");
    lastOptions().onError?.(new Error(""));
    expect(handleError).toHaveBeenLastCalledWith("Failed to prepare royalty split transaction.");
  });

  it("submit split strips extra fields, sets idempotency and toasts on success", () => {
    setup().useSubmitRoyaltySplit();
    const opts = lastOptions();
    const vars: SubmitRoyaltySplitRequest = { songId: "s1", signedXdr: "XDR", idempotencyKey: "k1" };
    expect(opts.requestBody?.(vars)).toEqual({ songId: "s1", signedXdr: "XDR" });
    expect(opts.requestHeaders?.(vars)).toEqual({ "Idempotency-Key": "k1" });
    opts.onSuccess?.();
    expect(handleSuccess).toHaveBeenCalledWith("Royalty split configured on-chain!");
    opts.onError?.(new Error(""));
    expect(handleError).toHaveBeenCalledWith("Failed to submit royalty split transaction.");
  });

  it("generates an idempotency key when none is given", () => {
    const uuid = vi.spyOn(crypto, "randomUUID").mockReturnValue("1-2-3-4-5");
    setup().useSubmitRoyaltySplit();
    expect(lastOptions().requestHeaders?.({ songId: "s", signedXdr: "x" })).toEqual({
      "Idempotency-Key": "1-2-3-4-5",
    });
    uuid.mockRestore();
  });

  it("update split uses the update endpoint and default error text", () => {
    setup().useUpdateRoyaltySplit();
    expect(lastEndpoint()).toContain("prepare-update-royalty-split");
    lastOptions().onError?.(new Error(""));
    expect(handleError).toHaveBeenCalledWith("Failed to prepare royalty split update.");
  });

  it("request types accept the documented shapes", () => {
    const prepare: PrepareRoyaltySplitRequest = { songId: "s", splits: [] };
    const update: UpdateRoyaltySplitRequest = { songId: "s", splitId: "x", splits: [] };
    expect(prepare.splits).toEqual(update.splits);
  });
});

describe("formatBasisPoints", () => {
  it("formats basis points as percentages", () => {
    expect(formatBasisPoints(2500)).toBe("25.00%");
    expect(formatBasisPoints(0)).toBe("0.00%");
    expect(formatBasisPoints(1)).toBe("0.01%");
    expect(formatBasisPoints(10_000)).toBe("100.00%");
  });
});

describe("calculateRoyaltyShares", () => {
  it("splits an amount by basis points, flooring fractions", () => {
    const shares = calculateRoyaltyShares(
      [
        { recipient: "GA", basisPoints: 3333 },
        { recipient: "GB", basisPoints: 6667 },
      ],
      100
    );
    expect(shares).toEqual([
      { address: "GA", shareStroops: 33, sharePercentage: "33.33%" },
      { address: "GB", shareStroops: 66, sharePercentage: "66.67%" },
    ]);
  });

  it("returns an empty list for no splits", () => {
    expect(calculateRoyaltyShares([], 1000)).toEqual([]);
  });
});

describe("validateRoyaltyTotal", () => {
  it("accepts exactly 100%", () => {
    expect(validateRoyaltyTotal([{ recipient: "GA", basisPoints: 10_000 }])).toBe(true);
  });
  it("rejects under, over and empty totals", () => {
    expect(validateRoyaltyTotal([{ recipient: "GA", basisPoints: 9_999 }])).toBe(false);
    expect(validateRoyaltyTotal([{ recipient: "GA", basisPoints: 10_001 }])).toBe(false);
    expect(validateRoyaltyTotal([])).toBe(false);
  });
});
