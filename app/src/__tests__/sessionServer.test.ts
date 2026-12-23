// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import {
  applySessionCookies, clearSessionCookies, getBackendBaseUrl,
  isSameOriginRequest, revokeRefreshToken, rotateSession,
} from "@/lib/sessionServer";
import {
  CLAIMS_COOKIE, LEGACY_JWT_COOKIE, REFRESH_COOKIE, SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS, TWO_FACTOR_COOKIE,
} from "@/lib/session";

const TOKEN = "header.eyJleHAiOjF9.signature";
const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", " https://api.example.test/api/// ");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("session server helpers", () => {
  it("normalizes configured backend and falls back for blank config", () => {
    expect(getBackendBaseUrl()).toBe("https://api.example.test/api");
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", " ");
    expect(getBackendBaseUrl()).toBe("http://localhost:3000/api");
  });

  it("keeps credentials httpOnly, claims readable and clears legacy JWT", () => {
    const response = NextResponse.json({});
    applySessionCookies(response, { token: TOKEN, refreshToken: "fixture-refresh" }, true);
    expect(response.cookies.get(SESSION_COOKIE)).toMatchObject({
      value: TOKEN, httpOnly: true, path: "/", sameSite: "lax", maxAge: SESSION_MAX_AGE_SECONDS,
    });
    expect(response.cookies.get(REFRESH_COOKIE)).toMatchObject({ value: "fixture-refresh", httpOnly: true });
    expect(response.cookies.get(CLAIMS_COOKIE)).toMatchObject({ value: "eyJleHAiOjF9", httpOnly: false });
    expect(response.cookies.get(TWO_FACTOR_COOKIE)).toMatchObject({ value: "1", httpOnly: false });
    expect(response.cookies.get(LEGACY_JWT_COOKIE)).toMatchObject({ value: "", maxAge: 0 });
  });

  it("expires missing refresh token and can clear every session cookie", () => {
    const response = NextResponse.json({});
    applySessionCookies(response, { token: TOKEN }, false);
    expect(response.cookies.get(REFRESH_COOKIE)).toMatchObject({ value: "", maxAge: 0 });
    expect(response.cookies.get(TWO_FACTOR_COOKIE)?.value).toBe("0");
    clearSessionCookies(response);
    for (const name of [SESSION_COOKIE, REFRESH_COOKIE, CLAIMS_COOKIE, TWO_FACTOR_COOKIE, LEGACY_JWT_COOKIE]) {
      expect(response.cookies.get(name)).toMatchObject({ value: "", maxAge: 0, path: "/" });
    }
  });

  it("rotates tokens using a no-store POST and retains refresh token when omitted", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ token: TOKEN, refreshToken: "changed" }));
    expect(await rotateSession("old")).toEqual({ token: TOKEN, refreshToken: "changed" });
    expect(fetchMock).toHaveBeenCalledWith("https://api.example.test/api/auth/refresh", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: "old" }), cache: "no-store",
    });
    fetchMock.mockResolvedValueOnce(Response.json({ token: TOKEN }));
    expect(await rotateSession("old")).toEqual({ token: TOKEN, refreshToken: "old" });
  });

  it("returns null for refused, malformed and unavailable refresh responses", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));
    fetchMock.mockResolvedValueOnce(Response.json({ token: "bad" }));
    fetchMock.mockResolvedValueOnce(new Response("invalid JSON"));
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    for (let i = 0; i < 4; i++) expect(await rotateSession("old")).toBeNull();
  });

  it("revokes refresh tokens on a best-effort basis", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(revokeRefreshToken("old")).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith("https://api.example.test/api/auth/logout", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: "old" }), cache: "no-store",
    });
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    await expect(revokeRefreshToken("old")).resolves.toBeUndefined();
  });

  it("rejects foreign origin and cross-site requests without origin", () => {
    const request = (headers: HeadersInit) => new NextRequest("https://artist.example.test/api/auth/login", { headers });
    expect(isSameOriginRequest(request({ origin: "https://artist.example.test" }))).toBe(true);
    expect(isSameOriginRequest(request({ origin: "https://foreign.example.test" }))).toBe(false);
    expect(isSameOriginRequest(request({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOriginRequest(request({ "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOriginRequest(request({}))).toBe(true);
  });
});
