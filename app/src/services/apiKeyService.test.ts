import { beforeEach, describe, expect, it, vi } from "vitest";
import axios from "axios";
import { createApiKey, fetchApiKeys, revokeApiKey, type ApiKey } from "./apiKeyService";

vi.mock("axios", () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

const mocked = vi.mocked(axios);

const key: ApiKey = {
  id: "k1",
  name: "CI",
  prefix: "ab_",
  lastFour: "1234",
  scopes: ["read"],
  tier: "free",
  createdAt: "2026-01-01T00:00:00Z",
};

beforeEach(() => vi.clearAllMocks());

describe("apiKeyService", () => {
  it("fetches api keys", async () => {
    mocked.get.mockResolvedValue({ data: { keys: [key] } });
    await expect(fetchApiKeys()).resolves.toEqual([key]);
    expect(mocked.get).toHaveBeenCalledWith("/api/api-keys");
  });

  it("returns an empty list when there are no keys", async () => {
    mocked.get.mockResolvedValue({ data: { keys: [] } });
    await expect(fetchApiKeys()).resolves.toEqual([]);
  });

  it("creates an api key and returns the unmasked key once", async () => {
    mocked.post.mockResolvedValue({ data: { key: "ab_secret1234", apiKey: key } });
    const payload = { name: "CI", scopes: ["read"] };
    await expect(createApiKey(payload)).resolves.toEqual({ key: "ab_secret1234", apiKey: key });
    expect(mocked.post).toHaveBeenCalledWith("/api/api-keys", payload);
  });

  it("revokes an api key by id", async () => {
    mocked.delete.mockResolvedValue({});
    await expect(revokeApiKey("k1")).resolves.toBeUndefined();
    expect(mocked.delete).toHaveBeenCalledWith("/api/api-keys/k1");
  });

  it("propagates request errors to the caller", async () => {
    mocked.get.mockRejectedValue(new Error("401"));
    mocked.post.mockRejectedValue(new Error("400"));
    mocked.delete.mockRejectedValue(new Error("404"));
    await expect(fetchApiKeys()).rejects.toThrow("401");
    await expect(createApiKey({ name: "", scopes: [] })).rejects.toThrow("400");
    await expect(revokeApiKey("missing")).rejects.toThrow("404");
  });
});
