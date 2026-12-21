import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

const privyState = vi.hoisted(() => ({
  current: {
    user: null as { linkedAccounts: unknown[] } | null,
    ready: true,
    linkGoogle: vi.fn(),
    linkTwitter: vi.fn(),
    linkEmail: vi.fn(),
    linkWallet: vi.fn(),
    unlinkGoogle: vi.fn(),
    unlinkTwitter: vi.fn(),
    unlinkEmail: vi.fn(),
    unlinkWallet: vi.fn(),
  },
}));

vi.mock("@privy-io/react-auth", () => ({
  usePrivy: () => privyState.current,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import LinkedAccountsPage from "@/app/dashboard/settings/linked-accounts/page";
import { toast } from "sonner";

const WALLET_ADDRESS = "GABCWALLET1234567890";

describe("LinkedAccountsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    privyState.current = {
      user: {
        linkedAccounts: [
          { type: "google_oauth", email: "artist@example.com", verified: true },
          { type: "wallet", address: WALLET_ADDRESS, verified: true },
        ],
      },
      ready: true,
      linkGoogle: vi.fn().mockResolvedValue(undefined),
      linkTwitter: vi.fn().mockResolvedValue(undefined),
      linkEmail: vi.fn().mockResolvedValue(undefined),
      linkWallet: vi.fn().mockResolvedValue(undefined),
      unlinkGoogle: vi.fn().mockResolvedValue(undefined),
      unlinkTwitter: vi.fn().mockResolvedValue(undefined),
      unlinkEmail: vi.fn().mockResolvedValue(undefined),
      unlinkWallet: vi.fn().mockResolvedValue(undefined),
    };
  });

  it("shows a loading state before Privy is ready", () => {
    privyState.current.ready = false;
    const { container } = render(<LinkedAccountsPage />);

    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    expect(screen.queryByText("Linked accounts")).not.toBeInTheDocument();
  });

  it("renders the linked social accounts and wallets", async () => {
    render(<LinkedAccountsPage />);

    await waitFor(() => expect(screen.getByText("Google")).toBeInTheDocument());
    expect(screen.getByText("artist@example.com")).toBeInTheDocument();
    expect(screen.getByText("Wallet")).toBeInTheDocument();
    expect(screen.getByText(WALLET_ADDRESS)).toBeInTheDocument();
  });

  it("shows an empty state when no socials are linked", async () => {
    privyState.current.user = { linkedAccounts: [{ type: "wallet", address: WALLET_ADDRESS }] };
    render(<LinkedAccountsPage />);

    await waitFor(() => expect(screen.getByText("No socials linked")).toBeInTheDocument());
  });

  it("links a Google account and shows a success toast", async () => {
    render(<LinkedAccountsPage />);
    await waitFor(() => screen.getByText("Google"));

    fireEvent.click(screen.getByRole("button", { name: "Link Google" }));

    await waitFor(() => expect(privyState.current.linkGoogle).toHaveBeenCalledOnce());
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Google linked successfully"));
  });

  it("opens a confirmation dialog and unlinks a wallet on confirm", async () => {
    render(<LinkedAccountsPage />);
    await waitFor(() => screen.getByText("Wallet"));

    fireEvent.click(screen.getByRole("button", { name: /unlink wallet/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^unlink$/i }));

    await waitFor(() =>
      expect(privyState.current.unlinkWallet).toHaveBeenCalledWith(WALLET_ADDRESS)
    );
  });

  it("prevents unlinking the last login method", async () => {
    privyState.current.user = {
      linkedAccounts: [{ type: "google_oauth", email: "solo@example.com", verified: true }],
    };
    render(<LinkedAccountsPage />);

    await waitFor(() => screen.getByText("Google"));
    expect(screen.getByRole("button", { name: /unlink google/i })).toBeDisabled();
  });

  it("has no critical axe violations", async () => {
    const { container } = render(<LinkedAccountsPage />);
    await waitFor(() => screen.getByText("Google"));

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
