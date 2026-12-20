// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST, PUT, PATCH, DELETE } from "@/app/api/backend/[...path]/route";
import { SESSION_COOKIE, REFRESH_COOKIE } from "@/lib/session";

const mock = vi.hoisted(() => ({ rotate: vi.fn(), apply: vi.fn(), clear: vi.fn(), fetch: vi.fn() }));
vi.mock("@/lib/sessionServer", () => ({
  getBackendBaseUrl: () => "https://backend.example.test/api",
  rotateSession: mock.rotate, applySessionCookies: mock.apply, clearSessionCookies: mock.clear,
}));
const context = { params: Promise.resolve({ path: ["artist", "a/b"] }) };
function request(method: string, options: { headers?: HeadersInit; body?: string } = {}) {
  return new NextRequest("https://artist.example.test/api/backend/artist/a%2Fb?limit=2", {
    method, headers: options.headers, body: options.body,
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", mock.fetch);
});
afterEach(() => vi.unstubAllGlobals());

describe("backend proxy", () => {
  it("encodes path segments, forwards query, uses cookie token and strips unsafe headers", async () => {
    mock.fetch.mockResolvedValue(Response.json({ ok: true }, {
      headers: { "set-cookie": "upstream=private", "x-observation": "fixture", "content-encoding": "gzip" },
    }));
    const result = await GET(request("GET", { headers: {
      cookie: SESSION_COOKIE + "=fixture-token", authorization: "Bearer untrusted", "x-custom": "yes",
    } }), context);
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({ ok: true });
    const [url, init] = mock.fetch.mock.calls[0];
    expect(url).toBe("https://backend.example.test/api/artist/a%2Fb?limit=2");
    expect(init.method).toBe("GET");
    expect(init.cache).toBe("no-store");
    expect(init.headers.get("authorization")).toBe("Bearer fixture-token");
    expect(init.headers.has("cookie")).toBe(false);
    expect(init.headers.get("x-custom")).toBe("yes");
    expect(result.headers.has("set-cookie")).toBe(false);
    expect(result.headers.has("content-encoding")).toBe(false);
    expect(result.headers.get("cache-control")).toBe("private, no-store");
  });

  it.each([["POST", POST], ["PUT", PUT], ["PATCH", PATCH], ["DELETE", DELETE]] as const)(
    "forwards %s and the exact buffered body", async (method, handler) => {
      mock.fetch.mockResolvedValue(new Response(null, { status: 204 }));
      const response = await handler(request(method, { body: '{"fixture":2}' }), context);
      expect(response.status).toBe(204);
      expect(await response.text()).toBe("");
      const init = mock.fetch.mock.calls[0][1];
      expect(init.method).toBe(method);
      expect(new TextDecoder().decode(init.body)).toBe('{"fixture":2}');
    },
  );

  it("retries a buffered request only once using a rotated token", async () => {
    mock.fetch.mockResolvedValueOnce(Response.json({}, { status: 401 }))
      .mockResolvedValueOnce(Response.json({ ok: true }));
    mock.rotate.mockResolvedValue({ token: "new", refreshToken: "new-refresh" });
    const response = await POST(request("POST", {
      headers: { cookie: SESSION_COOKIE + "=old; " + REFRESH_COOKIE + "=refresh" }, body: "fixture",
    }), context);
    expect(response.status).toBe(200);
    expect(mock.rotate).toHaveBeenCalledWith("refresh");
    expect(mock.fetch).toHaveBeenCalledTimes(2);
    expect(mock.fetch.mock.calls[1][1].headers.get("authorization")).toBe("Bearer new");
    expect(mock.fetch.mock.calls[1][1].body).toBe(mock.fetch.mock.calls[0][1].body);
    expect(mock.apply).toHaveBeenCalledTimes(1);
  });

  it("clears cookies when refresh fails and preserves the upstream 401", async () => {
    mock.fetch.mockResolvedValue(Response.json({ error: "expired" }, { status: 401 }));
    mock.rotate.mockResolvedValue(null);
    const response = await GET(request("GET", { headers: { cookie: REFRESH_COOKIE + "=refresh" } }), context);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "expired" });
    expect(mock.clear).toHaveBeenCalledTimes(1);
    expect(mock.fetch).toHaveBeenCalledTimes(1);
  });

  it("returns refreshed-session hint without replaying a streamed upload", async () => {
    mock.fetch.mockResolvedValue(Response.json({ error: "expired" }, { status: 401 }));
    mock.rotate.mockResolvedValue({ token: "new", refreshToken: "new-refresh" });
    const response = await POST(request("POST", {
      headers: { cookie: SESSION_COOKIE + "=old; " + REFRESH_COOKIE + "=refresh", "content-type": "application/octet-stream" }, body: "fixture",
    }), context);
    expect(response.status).toBe(401);
    expect(response.headers.get("x-session-refreshed")).toBe("1");
    expect(mock.fetch).toHaveBeenCalledTimes(1);
    expect(mock.fetch.mock.calls[0][1].duplex).toBe("half");
    expect(mock.apply).toHaveBeenCalledTimes(1);
  });

  it("returns a generic 502 on transport failure", async () => {
    mock.fetch.mockRejectedValue(new Error("private upstream information"));
    const response = await GET(request("GET"), context);
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ success: false, message: "Backend unavailable" });
  });
});
