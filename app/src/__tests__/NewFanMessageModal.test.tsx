// Component tests for NewFanMessageModal (#939).
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";

const { mockGetFans, mockOpenConversation } = vi.hoisted(() => ({
  mockGetFans: vi.fn(),
  mockOpenConversation: vi.fn(),
}));

vi.mock("@/services/fanMessagingService", () => ({
  getFansWithoutConversation: mockGetFans,
  openConversationWithFan: mockOpenConversation,
}));
vi.mock("@/components/shared/Modal", () => ({
  default: ({
    open,
    title,
    children,
  }: {
    open: boolean;
    title: string;
    children: React.ReactNode;
  }) => (open ? <div role="dialog" aria-label={title}>{children}</div> : null),
}));

import NewFanMessageModal from "@/components/fanMessaging/NewFanMessageModal";

const fans = [
  { id: "1", displayName: "Alice Artist", handle: "@alice", isFollower: true },
  { id: "2", displayName: "Bob Builder", handle: "@bob", isFollower: false },
];

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("NewFanMessageModal", () => {
  it("renders nothing when closed", () => {
    mockGetFans.mockReturnValue(fans);
    const { container } = render(
      <NewFanMessageModal open={false} onOpenChange={vi.fn()} onOpened={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("lists fans without a conversation when open", () => {
    mockGetFans.mockReturnValue(fans);
    render(<NewFanMessageModal open onOpenChange={vi.fn()} onOpened={vi.fn()} />);
    expect(screen.getByText("Alice Artist")).toBeInTheDocument();
    expect(screen.getByText("Bob Builder")).toBeInTheDocument();
    expect(screen.getByText("Follower")).toBeInTheDocument();
  });

  it("filters the list as the artist types a search query", () => {
    mockGetFans.mockReturnValue(fans);
    render(<NewFanMessageModal open onOpenChange={vi.fn()} onOpened={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/search fans/i), { target: { value: "bob" } });
    expect(screen.queryByText("Alice Artist")).not.toBeInTheDocument();
    expect(screen.getByText("Bob Builder")).toBeInTheDocument();
  });

  it("shows an empty state when there is no fan left to message", () => {
    mockGetFans.mockReturnValue([]);
    render(<NewFanMessageModal open onOpenChange={vi.fn()} onOpened={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent(/already messaged every fan/i);
  });

  it("opens the conversation and closes the modal when a fan is selected", () => {
    mockGetFans.mockReturnValue(fans);
    mockOpenConversation.mockReturnValue({ id: 1, fanName: "Alice Artist" });
    const onOpenChange = vi.fn();
    const onOpened = vi.fn();
    render(<NewFanMessageModal open onOpenChange={onOpenChange} onOpened={onOpened} />);
    fireEvent.click(screen.getByText("Alice Artist"));
    expect(mockOpenConversation).toHaveBeenCalledWith("1");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onOpened).toHaveBeenCalledWith({ id: 1, fanName: "Alice Artist" });
  });

  it("does nothing when the selected fan cannot be opened", () => {
    mockGetFans.mockReturnValue(fans);
    mockOpenConversation.mockReturnValue(undefined);
    const onOpenChange = vi.fn();
    const onOpened = vi.fn();
    render(<NewFanMessageModal open onOpenChange={onOpenChange} onOpened={onOpened} />);
    fireEvent.click(screen.getByText("Alice Artist"));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onOpened).not.toHaveBeenCalled();
  });
});
