import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_COOKIE } from "@/lib/session";
import { fetchServerBackend } from "@/lib/serverBackend";

const mocks = vi.hoisted(() => ({ cookies: vi.fn(), get: vi.fn(), fetch: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/lib/sessionServer", () => ({ getBackendBaseUrl: () => "https://api.example.test/api" }));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.cookies.mockResolvedValue({ get: mocks.get });
  mocks.get.mockReturnValue({ value: "fixture-token" });
  vi.stubGlobal("fetch", mocks.fetch);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("fetchServerBackend", () => {
  it("returns typed JSON using the session cookie and disables caching", async () => {
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ total: 9 }), { status: 200 }));
    expect(await fetchServerBackend<{ total: number }>("/earnings")).toEqual({ total: 9 });
    expect(mocks.get).toHaveBeenCalledWith(SESSION_COOKIE);
    expect(mocks.fetch).toHaveBeenCalledWith("https://api.example.test/api/earnings", {
      headers: { Accept: "application/json", Authorization: "Bearer fixture-token" },
      cache: "no-store",
    });
  });

  it("does not fetch without a session", async () => {
    mocks.get.mockReturnValue(undefined);
    expect(await fetchServerBackend("/earnings")).toBeUndefined();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it("silently treats unauthorized responses as unavailable", async () => {
    mocks.fetch.mockResolvedValue(new Response(null, { status: 401 }));
    expect(await fetchServerBackend("/earnings")).toBeUndefined();
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each([403, 404, 503])("handles HTTP %s without parsing its body", async (status) => {
    mocks.fetch.mockResolvedValue(new Response("not JSON", { status }));
    expect(await fetchServerBackend("/earnings")).toBeUndefined();
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining(String(status)));
  });

  it("handles transport errors and invalid JSON", async () => {
    mocks.fetch.mockRejectedValueOnce(new Error("offline"));
    mocks.fetch.mockResolvedValueOnce(new Response("invalid JSON"));
    expect(await fetchServerBackend("/earnings")).toBeUndefined();
    expect(await fetchServerBackend("/earnings")).toBeUndefined();
    expect(console.error).toHaveBeenCalledTimes(2);
  });
});
