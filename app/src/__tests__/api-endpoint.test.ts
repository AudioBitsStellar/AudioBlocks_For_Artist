import { describe, expect, it } from "vitest";
import {
  AUTH_ENDPOINTS, USER_ENDPOINTS, ARTIST_UPLOAD_ENDPOINTS,
  ARTIST_ONCHAIN_ENDPOINTS, SONG_ONCHAIN_ENDPOINTS, MERCH_ENDPOINTS,
  EARNINGS_ENDPOINTS, ARTIST_STATS_ENDPOINTS,
} from "@/api/api-endpoint";

describe("API endpoint contracts", () => {
  it("pins authentication and profile routes", () => {
    expect(AUTH_ENDPOINTS.REGISTER_EMAIL).toBe("/auth/register-email");
    expect(AUTH_ENDPOINTS.LOGIN_EMAIL).toBe("/auth/login-email");
    expect(AUTH_ENDPOINTS.VERIFY_EMAIL("token-123")).toBe("/auth/verify-email/token-123");
    expect(USER_ENDPOINTS).toEqual({
      PROFILE: "/users/profile", UPDATE_PROFILE: "/artist/update-profile",
    });
  });

  it("pins uploads and artist wallet setup routes", () => {
    expect(ARTIST_UPLOAD_ENDPOINTS).toEqual({
      UPLOAD_COVER: "/song/upload/cover",
      UPLOAD_CHUNK: "/song/upload/chunk",
      UPLOAD_SONG: "/song/upload/finalize",
      TRANSCRIBE_LYRICS: "/song/upload/transcribe-lyrics",
      SUGGEST_TAGS: "/song/upload/suggest-tags",
    });
    expect(ARTIST_ONCHAIN_ENDPOINTS).toEqual({
      CONNECT_WALLET: "/artist/onchain/connect-wallet",
      PREPARE_SETUP: "/artist/onchain/prepare-setup",
      SUBMIT_SETUP: "/artist/onchain/submit-setup",
    });
  });

  it("distinguishes preparation from submission for mint and transfer", () => {
    expect(SONG_ONCHAIN_ENDPOINTS.prepareMint("track-1")).toBe("/song/track-1/onchain/prepare-mint");
    expect(SONG_ONCHAIN_ENDPOINTS.submitMint("track-1")).toBe("/song/track-1/onchain/submit-mint");
    expect(SONG_ONCHAIN_ENDPOINTS.prepareTransfer("track-1")).toBe("/song/track-1/onchain/prepare-transfer");
    expect(SONG_ONCHAIN_ENDPOINTS.submitTransfer("track-1")).toBe("/song/track-1/onchain/submit-transfer");
  });

  it("pins merch collection, item and order routes including zero ID", () => {
    expect(MERCH_ENDPOINTS.LIST).toBe("/artist/merches");
    expect(MERCH_ENDPOINTS.CREATE).toBe("/artist/merches");
    expect(MERCH_ENDPOINTS.UPDATE(12)).toBe("/artist/merches/12");
    expect(MERCH_ENDPOINTS.DELETE(0)).toBe("/artist/merches/0");
    expect(MERCH_ENDPOINTS.CREATE_ORDER(12)).toBe("/artist/merches/12/orders");
    expect(MERCH_ENDPOINTS.ORDERS).toBe("/artist/merches/orders");
  });

  it("pins earnings and encodes artist IDs as one path segment", () => {
    expect(EARNINGS_ENDPOINTS).toEqual({
      ROYALTY_PAYOUTS_EXPORT: "/royalty-payouts/export",
      GET_PLATFORM_REVENUE: "/artist/earnings/platforms",
      GET_PAYOUTS: "/artist/earnings/payouts",
    });
    expect(ARTIST_STATS_ENDPOINTS.STATS("artist-1")).toBe("/artists/artist-1/stats");
    expect(ARTIST_STATS_ENDPOINTS.STATS("a/b?#% é")).toBe("/artists/a%2Fb%3F%23%25%20%C3%A9/stats");
    expect(() => ARTIST_STATS_ENDPOINTS.STATS(String.fromCharCode(0xd800))).toThrow(URIError);
  });
});
