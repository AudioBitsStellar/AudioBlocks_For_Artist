import { afterEach, describe, expect, it } from "vitest";
import { CACHE_TIME } from "@/api/cachePolicy";
import { CACHE_GC_TIME_MS, clearQueryCache, queryClient } from "@/api/queryClientInstance";

afterEach(() => clearQueryCache());

describe("dashboard QueryClient defaults", () => {
  it("uses the documented cache and refetch policy", () => {
    const defaults = queryClient.getDefaultOptions();
    expect(CACHE_GC_TIME_MS).toBe(600_000);
    expect(defaults.queries).toMatchObject({
      staleTime: CACHE_TIME.LONG, gcTime: CACHE_GC_TIME_MS,
      refetchOnWindowFocus: false, refetchOnReconnect: true,
    });
    expect(defaults.mutations?.retry).toBe(0);
  });

  it("does not retry client errors but retries transient errors below the limit", () => {
    const retry = queryClient.getDefaultOptions().queries?.retry;
    if (typeof retry !== "function") throw new Error("Expected retry policy function");
    for (const status of [400, 401, 403, 404, 429, 499]) {
      expect(retry(0, Object.assign(new Error("client error"), { status }))).toBe(false);
    }
    for (const status of [399, 500, 503]) {
      const error = Object.assign(new Error("transient"), { status });
      expect(retry(2, error)).toBe(true);
      expect(retry(3, error)).toBe(false);
    }
    expect(retry(0, new Error("network error"))).toBe(true);
    expect(retry(3, new Error("network error"))).toBe(false);
  });

  it("clears cached data and mutations between sessions, even when already empty", () => {
    queryClient.setQueryData(["artist", "earnings"], { total: 42 });
    queryClient.setQueryData(["artist", "profile"], { name: "Old artist" });
    queryClient.getMutationCache().build(queryClient, { mutationKey: ["profile"] });
    expect(queryClient.getQueryCache().getAll()).toHaveLength(2);
    expect(queryClient.getMutationCache().getAll()).toHaveLength(1);
    clearQueryCache();
    expect(queryClient.getQueryData(["artist", "earnings"])).toBeUndefined();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(queryClient.getMutationCache().getAll()).toHaveLength(0);
    expect(() => clearQueryCache()).not.toThrow();
  });
});
