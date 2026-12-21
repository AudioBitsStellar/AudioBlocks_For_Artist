import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/inboxEvents", () => ({ notifyInboxUnreadChanged: vi.fn() }));

import { notifyInboxUnreadChanged } from "@/services/inboxEvents";
import {
  findConversations,
  getFanConversation,
  getFanConversations,
  getFans,
  getUnreadTotal,
  markConversationRead,
  resetFanMessaging,
  setConversationMuted,
} from "./fanMessagingService";

const STORAGE_KEY = "audioblocks:fan-conversations:v1";

beforeEach(() => {
  localStorage.clear();
  resetFanMessaging();
  vi.mocked(notifyInboxUnreadChanged).mockClear();
});

describe("fanMessagingService", () => {
  it("returns the fan roster", () => {
    const fans = getFans();
    expect(fans).toHaveLength(5);
    expect(fans[0]).toMatchObject({ id: "fan_001", handle: "@tomothy" });
  });

  it("loads seed conversations when storage is empty", () => {
    const conversations = getFanConversations();
    expect(conversations.map((c) => c.id)).toEqual([1, 2, 3, 4]);
  });

  it("gets a conversation by id, or undefined for unknown ids", () => {
    expect(getFanConversation(2)?.fanName).toBe("Evan Howard");
    expect(getFanConversation(999)).toBeUndefined();
  });

  it("counts unread messages, ignoring muted threads", () => {
    expect(getUnreadTotal()).toBe(3);
    setConversationMuted(1, true);
    expect(getUnreadTotal()).toBe(1);
  });

  it("filters conversations by query and filter, newest first", () => {
    expect(findConversations().map((c) => c.id)).toEqual([1, 2, 3, 4]);
    expect(findConversations("", "unread").map((c) => c.id)).toEqual([1, 3]);
    expect(findConversations("", "muted").map((c) => c.id)).toEqual([4]);
    expect(findConversations("lagos").map((c) => c.id)).toEqual([3]);
    expect(findConversations("no-such-text")).toEqual([]);
  });

  it("marks a conversation read, persists and notifies", () => {
    const updated = markConversationRead(1);
    expect(updated?.unreadCount).toBe(0);
    expect(getUnreadTotal()).toBe(1);
    expect(notifyInboxUnreadChanged).toHaveBeenCalledTimes(1);
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    expect(stored.find((c: { id: number }) => c.id === 1).unreadCount).toBe(0);
  });

  it("returns undefined and does not notify for unknown ids", () => {
    expect(markConversationRead(999)).toBeUndefined();
    expect(setConversationMuted(999, true)).toBeUndefined();
    expect(notifyInboxUnreadChanged).not.toHaveBeenCalled();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("toggles mute state", () => {
    expect(setConversationMuted(4, false)?.isMuted).toBe(false);
    expect(setConversationMuted(2, true)?.isMuted).toBe(true);
    expect(findConversations("", "muted").map((c) => c.id)).toEqual([2]);
  });

  it("restores state from localStorage after reset", () => {
    markConversationRead(3);
    resetFanMessaging();
    expect(getFanConversation(3)?.unreadCount).toBe(0);
  });

  it("falls back to seed data when stored JSON is corrupt", () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    expect(getFanConversations()).toHaveLength(4);
  });

  it("keeps working in memory when storage writes fail", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceeded");
    });
    expect(markConversationRead(1)?.unreadCount).toBe(0);
    expect(notifyInboxUnreadChanged).toHaveBeenCalled();
    spy.mockRestore();
  });
});
