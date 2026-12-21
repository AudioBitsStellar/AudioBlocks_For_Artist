import { afterEach, describe, expect, it, vi } from "vitest";
import {
  INBOX_UNREAD_CHANGED_EVENT,
  notifyInboxUnreadChanged,
  subscribeToInboxUnread,
} from "./inboxEvents";

describe("inboxEvents", () => {
  const cleanups: Array<() => void> = [];
  afterEach(() => {
    cleanups.splice(0).forEach((fn) => fn());
    vi.restoreAllMocks();
  });

  it("exposes a namespaced event name", () => {
    expect(INBOX_UNREAD_CHANGED_EVENT).toBe("audioblocks:inbox-unread-changed");
  });

  it("notifies same-tab subscribers", () => {
    const onChange = vi.fn();
    cleanups.push(subscribeToInboxUnread(onChange));
    notifyInboxUnreadChanged();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("notifies subscribers on cross-tab storage events", () => {
    const onChange = vi.fn();
    cleanups.push(subscribeToInboxUnread(onChange));
    window.dispatchEvent(new StorageEvent("storage", { key: "anything" }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("stops notifying after unsubscribe", () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeToInboxUnread(onChange);
    unsubscribe();
    notifyInboxUnreadChanged();
    window.dispatchEvent(new StorageEvent("storage"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("supports multiple independent subscribers", () => {
    const a = vi.fn();
    const b = vi.fn();
    const unsubA = subscribeToInboxUnread(a);
    cleanups.push(subscribeToInboxUnread(b));
    unsubA();
    notifyInboxUnreadChanged();
    expect(a).not.toHaveBeenCalled();
    expect(b).toHaveBeenCalledTimes(1);
  });

  it("dispatches the event on window", () => {
    const spy = vi.spyOn(window, "dispatchEvent");
    notifyInboxUnreadChanged();
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ type: INBOX_UNREAD_CHANGED_EVENT }));
  });
});
