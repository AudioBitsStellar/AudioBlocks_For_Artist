import { beforeEach, describe, expect, it, vi } from "vitest";

const post = vi.fn();
const del = vi.fn();
vi.mock("@/api/axios", () => ({
  createApiClient: vi.fn(async () => ({ post, delete: del })),
}));

import {
  MODERATION_STATUS_LABELS,
  bulkSetModerationStatus,
  clearModeration,
  deleteCommentOnBackend,
  getModerationMap,
  getModerationStatus,
  reportCommentToBackend,
  restoreComment,
} from "./commentModerationService";

beforeEach(() => {
  clearModeration();
  post.mockReset();
  del.mockReset();
});

describe("commentModerationService", () => {
  it("exposes a label for every status", () => {
    expect(MODERATION_STATUS_LABELS).toEqual({
      visible: "Visible",
      hidden: "Hidden",
      flagged: "Flagged",
      removed: "Removed",
    });
  });

  it("starts empty and defaults unknown comments to visible", () => {
    expect(getModerationMap()).toEqual({});
    expect(getModerationStatus(42)).toBe("visible");
  });

  it("reports a comment to the backend and flags it locally", async () => {
    post.mockResolvedValue({});
    await expect(reportCommentToBackend(7, "spam")).resolves.toBe(true);
    expect(post).toHaveBeenCalledWith("/comments/7/report", { reason: "spam" });
    expect(getModerationMap()["7"]).toMatchObject({ status: "flagged", reason: "spam" });
  });

  it("uses a default report reason", async () => {
    post.mockResolvedValue({});
    await reportCommentToBackend("a");
    expect(post).toHaveBeenCalledWith("/comments/a/report", { reason: "Reported by artist" });
  });

  it("still flags locally and returns false when the report request fails", async () => {
    post.mockRejectedValue(new Error("network"));
    await expect(reportCommentToBackend(3)).resolves.toBe(false);
    expect(getModerationStatus(3)).toBe("flagged");
  });

  it("deletes a comment on the backend and marks it removed", async () => {
    del.mockResolvedValue({});
    await expect(deleteCommentOnBackend(9)).resolves.toBe(true);
    expect(del).toHaveBeenCalledWith("/comments/9");
    expect(getModerationStatus("9")).toBe("removed");
  });

  it("marks removed and returns false when delete fails", async () => {
    del.mockRejectedValue(new Error("500"));
    await expect(deleteCommentOnBackend(9)).resolves.toBe(false);
    expect(getModerationStatus(9)).toBe("removed");
  });

  it("treats numeric and string ids the same and supports restore", () => {
    bulkSetModerationStatus([1, "2"], "hidden");
    expect(getModerationStatus("1")).toBe("hidden");
    expect(getModerationStatus(2)).toBe("hidden");
    restoreComment(1);
    expect(getModerationStatus(1)).toBe("visible");
  });

  it("returns a copy so callers cannot mutate internal state", () => {
    const map = getModerationMap();
    map["x"] = { status: "hidden", moderatedAt: "now" };
    expect(getModerationStatus("x")).toBe("visible");
  });
});
