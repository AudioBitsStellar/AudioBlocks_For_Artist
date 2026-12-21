import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { axe } from "vitest-axe";
import { WalletBalanceDisplay } from "@/components/common/wallet/WalletBalanceDisplay";
import { useStellarWallet } from "@/components/common/wallet/useStellarWallet";
import { fetchXlmBalance } from "@/lib/horizon";

vi.mock("@/components/common/wallet/useStellarWallet", () => ({
  useStellarWallet: vi.fn(),
}));

vi.mock("@/lib/horizon", () => ({
  fetchXlmBalance: vi.fn(),
}));

const mockUseStellarWallet = vi.mocked(useStellarWallet);
const mockFetchXlmBalance = vi.mocked(fetchXlmBalance);

describe("WalletBalanceDisplay", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders nothing when no wallet is connected", () => {
    mockUseStellarWallet.mockReturnValue({ address: null } as ReturnType<typeof useStellarWallet>);

    const { container } = render(<WalletBalanceDisplay />);
    expect(container).toBeEmptyDOMElement();
    expect(mockFetchXlmBalance).not.toHaveBeenCalled();
  });

  it("loads and formats the balance once a wallet is connected", async () => {
    mockUseStellarWallet.mockReturnValue({
      address: "GABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890ABCDEFGHIJKLMNOPQR",
    } as ReturnType<typeof useStellarWallet>);
    mockFetchXlmBalance.mockResolvedValue("1234.5");

    render(<WalletBalanceDisplay />);

    await waitFor(() => expect(screen.getByText("1,234.5")).toBeInTheDocument());
    expect(screen.getByText("XLM")).toBeInTheDocument();
    expect(mockFetchXlmBalance).toHaveBeenCalledWith(
      "GABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890ABCDEFGHIJKLMNOPQR"
    );
  });

  it("shows an error message when the balance fails to load", async () => {
    mockUseStellarWallet.mockReturnValue({
      address: "GABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890ABCDEFGHIJKLMNOPQR",
    } as ReturnType<typeof useStellarWallet>);
    mockFetchXlmBalance.mockRejectedValue(new Error("Horizon unreachable"));

    render(<WalletBalanceDisplay />);

    await waitFor(() => expect(screen.getByText("Horizon unreachable")).toBeInTheDocument());
  });

  it("falls back to a generic error message for a non-Error rejection", async () => {
    mockUseStellarWallet.mockReturnValue({
      address: "GABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890ABCDEFGHIJKLMNOPQR",
    } as ReturnType<typeof useStellarWallet>);
    mockFetchXlmBalance.mockRejectedValue("boom");

    render(<WalletBalanceDisplay />);

    await waitFor(() => expect(screen.getByText("Failed to load balance.")).toBeInTheDocument());
  });

  it("re-fetches the balance when the refresh button is clicked", async () => {
    mockUseStellarWallet.mockReturnValue({
      address: "GABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890ABCDEFGHIJKLMNOPQR",
    } as ReturnType<typeof useStellarWallet>);
    mockFetchXlmBalance.mockResolvedValue("10");

    render(<WalletBalanceDisplay />);
    await waitFor(() => expect(mockFetchXlmBalance).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole("button", { name: "Refresh balance" }));
    await waitFor(() => expect(mockFetchXlmBalance).toHaveBeenCalledTimes(2));
  });

  it("has no axe violations once a balance is loaded", async () => {
    mockUseStellarWallet.mockReturnValue({
      address: "GABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890ABCDEFGHIJKLMNOPQR",
    } as ReturnType<typeof useStellarWallet>);
    mockFetchXlmBalance.mockResolvedValue("10");

    const { container } = render(<WalletBalanceDisplay />);
    await waitFor(() => expect(screen.getByText("10")).toBeInTheDocument());

    expect(await axe(container)).toHaveNoViolations();
  });
});
