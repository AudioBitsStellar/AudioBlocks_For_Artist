import { describe, expect, it, vi } from "vitest";

vi.mock("@/api/queryClient", () => ({ useGet: vi.fn() }));

import { artistDirectoryStatuses, toArtistDirectoryEntries } from "./artistDirectoryService";
import type { ArtistDirectoryResponse } from "@/types/api";

describe("artistDirectoryService", () => {
  it("exposes all verification filters in order", () => {
    expect(artistDirectoryStatuses).toEqual(["all", "verified", "pending", "unverified"]);
  });

  it("returns an empty list for undefined or malformed responses", () => {
    expect(toArtistDirectoryEntries(undefined)).toEqual([]);
    expect(toArtistDirectoryEntries({ data: null } as unknown as ArtistDirectoryResponse)).toEqual(
      []
    );
    expect(toArtistDirectoryEntries({} as ArtistDirectoryResponse)).toEqual([]);
  });

  it("keeps valid rows and drops rows without id or handle", () => {
    const valid = { id: "1", handle: "sandy" };
    const response = {
      data: [valid, { id: "2" }, { handle: "x" }, null],
    } as unknown as ArtistDirectoryResponse;
    expect(toArtistDirectoryEntries(response)).toEqual([valid]);
  });
});
