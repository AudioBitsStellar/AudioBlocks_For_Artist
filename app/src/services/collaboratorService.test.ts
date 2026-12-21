import { beforeEach, describe, expect, it, vi } from "vitest";

const get = vi.fn();
vi.mock("@/api/axios", () => ({
  createApiClient: vi.fn(async () => ({ get })),
}));

import {
  INVITE_ROLE_LABELS,
  acceptInvite,
  clearInvites,
  createInvite,
  listInvites,
  listSongCollaborators,
  revokeInvite,
  type SongCollaborator,
} from "./collaboratorService";

beforeEach(() => {
  clearInvites();
  get.mockReset();
});

describe("collaboratorService invites", () => {
  it("has labels for each role", () => {
    expect(INVITE_ROLE_LABELS).toEqual({ owner: "Owner", manager: "Manager", viewer: "Viewer" });
  });

  it("lists no invites initially", () => {
    expect(listInvites()).toEqual([]);
  });

  it("creates a pending invite with a normalized email", () => {
    const result = createInvite({ email: "  Co@Artist.io ", role: "manager", message: " hi " });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.invite).toMatchObject({
      email: "co@artist.io",
      role: "manager",
      message: "hi",
      status: "pending",
    });
    expect(result.invite.token).toHaveLength(24);
    expect(listInvites()).toHaveLength(1);
  });

  it("rejects missing or invalid email and invalid role", () => {
    expect(createInvite({ email: "", role: "viewer" })).toEqual({
      ok: false,
      error: "Email address is required.",
    });
    expect(createInvite({ email: "nope", role: "viewer" })).toEqual({
      ok: false,
      error: "Enter a valid email address.",
    });
    expect(createInvite({ email: "a@b.co", role: "boss" as never })).toEqual({
      ok: false,
      error: "Choose a role for this collaborator.",
    });
  });

  it("rejects a duplicate pending invite but allows one after revoke", () => {
    const first = createInvite({ email: "a@b.co", role: "viewer" });
    expect(createInvite({ email: "A@b.co", role: "viewer" }).ok).toBe(false);
    if (!first.ok) throw new Error("expected ok");
    expect(revokeInvite(first.invite.id)?.status).toBe("revoked");
    expect(acceptInvite(first.invite.token)).toBeNull();
    expect(createInvite({ email: "a@b.co", role: "viewer" }).ok).toBe(true);
  });
});

describe("listSongCollaborators", () => {
  it("returns collaborators from the backend", async () => {
    const rows: SongCollaborator[] = [
      { id: "1", songId: "s1", userId: "u1", role: "producer", royaltyShare: 20 },
    ];
    get.mockResolvedValue({ data: { success: true, data: rows } });
    await expect(listSongCollaborators("s1")).resolves.toEqual(rows);
    expect(get).toHaveBeenCalledWith("/song/s1/collaborators");
  });

  it("returns an empty list when data is missing", async () => {
    get.mockResolvedValue({ data: {} });
    await expect(listSongCollaborators("s1")).resolves.toEqual([]);
  });

  it("returns an empty list on request failure", async () => {
    get.mockRejectedValue(new Error("network"));
    await expect(listSongCollaborators("s1")).resolves.toEqual([]);
  });
});
