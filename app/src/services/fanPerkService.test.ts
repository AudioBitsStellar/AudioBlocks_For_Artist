import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FanPerkService, type FanPerkInput } from "./fanPerkService";

const input: FanPerkInput = {
  title: "Backstage pass",
  description: "Meet the artist",
  minimumTier: "GOLD",
};

function response(body: unknown, ok = true) {
  return { ok, json: vi.fn().mockResolvedValue(body) } as unknown as Response;
}

describe("FanPerkService", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  describe("getPerks", () => {
    it("returns perks from the backend proxy", async () => {
      const perks = [{ id: "p1", ...input }];
      fetchMock.mockResolvedValue(response(perks));
      await expect(FanPerkService.getPerks()).resolves.toEqual(perks);
      expect(fetchMock).toHaveBeenCalledWith("/api/backend/artists/me/perks");
    });

    it("returns an empty list when the artist has no perks", async () => {
      fetchMock.mockResolvedValue(response([]));
      await expect(FanPerkService.getPerks()).resolves.toEqual([]);
    });

    it("throws when the response is not ok", async () => {
      fetchMock.mockResolvedValue(response({}, false));
      await expect(FanPerkService.getPerks()).rejects.toThrow("Failed to fetch fan perks");
    });

    it("propagates network failures to the caller", async () => {
      fetchMock.mockRejectedValue(new TypeError("Network down"));
      await expect(FanPerkService.getPerks()).rejects.toThrow("Network down");
    });
  });

  describe("createPerk", () => {
    it("POSTs the JSON body and returns the created perk", async () => {
      fetchMock.mockResolvedValue(response({ id: "p2", ...input }));
      await expect(FanPerkService.createPerk(input)).resolves.toEqual({ id: "p2", ...input });
      expect(fetchMock).toHaveBeenCalledWith("/api/backend/artists/me/perks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
    });

    it("throws when creation fails", async () => {
      fetchMock.mockResolvedValue(response({}, false));
      await expect(FanPerkService.createPerk(input)).rejects.toThrow("Failed to create fan perk");
    });
  });

  describe("updatePerk", () => {
    it("PUTs a partial update to the perk URL", async () => {
      fetchMock.mockResolvedValue(response({ id: "p1", ...input, title: "New" }));
      const result = await FanPerkService.updatePerk("p1", { title: "New" });
      expect(result.title).toBe("New");
      expect(fetchMock).toHaveBeenCalledWith("/api/backend/artists/me/perks/p1", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New" }),
      });
    });

    it("throws when the update fails", async () => {
      fetchMock.mockResolvedValue(response({}, false));
      await expect(FanPerkService.updatePerk("p1", {})).rejects.toThrow(
        "Failed to update fan perk"
      );
    });
  });

  describe("deletePerk", () => {
    it("DELETEs the perk and resolves without reading a body", async () => {
      const res = response(null);
      fetchMock.mockResolvedValue(res);
      await expect(FanPerkService.deletePerk("p9")).resolves.toBeUndefined();
      expect(fetchMock).toHaveBeenCalledWith("/api/backend/artists/me/perks/p9", {
        method: "DELETE",
      });
      expect(res.json).not.toHaveBeenCalled();
    });

    it("throws when deletion fails", async () => {
      fetchMock.mockResolvedValue(response({}, false));
      await expect(FanPerkService.deletePerk("p9")).rejects.toThrow("Failed to delete fan perk");
    });
  });
});
