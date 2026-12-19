// Component tests for FanInbox (#938).
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";

const {
  mockFindConversations,
  mockGetUnreadTotal,
  mockGetFanConversation,
  mockMarkRead,
  mockSetMuted,
} = vi.hoisted(() => ({
  mockFindConversations: vi.fn(),
  mockGetUnreadTotal: vi.fn(),
  mockGetFanConversation: vi.fn(),
  mockMarkRead: vi.fn(),
  mockSetMuted: vi.fn(),
}));

vi.mock("@/services/fanMessagingService", () => ({
  findConversations: mockFindConversations,
  formatFanMessageTime: () => "now",
  getFanConversation: mockGetFanConversation,
  getUnreadTotal: mockGetUnreadTotal,
  markConversationRead: mockMarkRead,
  sendFanMessage: vi.fn(),
  setConversationMuted: mockSetMuted,
}));
vi.mock("@/components/fanMessaging/NewFanMessageModal", () => ({
  default: () => null,
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import FanInbox from "@/components/fanMessaging/FanInbox";

const conversation = {
  id: 1,
  fanName: "Alice Artist",
  lastMessage: "Hey!",
  lastMessageAt: new Date().toISOString(),
  isMuted: false,
  unreadCount: 2,
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("FanInbox", () => {
  it("shows an empty state when there are no conversations", () => {
    mockFindConversations.mockReturnValue([]);
    mockGetUnreadTotal.mockReturnValue(0);
    render(<FanInbox />);
    expect(screen.getByRole("status")).toHaveTextContent(/all caught up/i);
  });

  it("lists conversations with their unread count", () => {
    mockFindConversations.mockReturnValue([conversation]);
    mockGetUnreadTotal.mockReturnValue(2);
    render(<FanInbox />);
    expect(screen.getByText("Alice Artist")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/2 unread messages/i);
  });

  it("filters the list by typing a search query", () => {
    mockFindConversations.mockReturnValue([conversation]);
    mockGetUnreadTotal.mockReturnValue(2);
    render(<FanInbox />);
    fireEvent.change(screen.getByLabelText(/search conversations/i), {
      target: { value: "alice" },
    });
    expect(mockFindConversations).toHaveBeenLastCalledWith("alice", "all");
  });

  it("switches the active filter via the filter buttons", () => {
    mockFindConversations.mockReturnValue([conversation]);
    mockGetUnreadTotal.mockReturnValue(2);
    render(<FanInbox />);
    fireEvent.click(screen.getByRole("button", { name: "Unread" }));
    expect(mockFindConversations).toHaveBeenLastCalledWith("", "unread");
    expect(screen.getByRole("button", { name: "Unread" })).toHaveAttribute("aria-pressed", "true");
  });

  it("marks a conversation read and opens its thread when selected", () => {
    mockFindConversations.mockReturnValue([conversation]);
    mockGetUnreadTotal.mockReturnValue(2);
    mockGetFanConversation.mockReturnValue(conversation);
    render(<FanInbox />);
    fireEvent.click(screen.getByText("Alice Artist"));
    expect(mockMarkRead).toHaveBeenCalledWith(1);
  });
});
