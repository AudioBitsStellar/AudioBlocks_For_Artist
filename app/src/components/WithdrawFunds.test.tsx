import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import WithdrawFunds from "./WithdrawFunds";

// --- Module mocks ---

vi.mock("@/components/common/wallet/useStellarWallet", () => ({
  useStellarWallet: () => ({ address: null }),
}));

const mockFetchAccountBalances = vi.fn();
const mockExplorerAccountUrl = vi.fn((addr: string) => `https://stellar.expert/explorer/testnet/account/${addr}`);
const mockExplorerTxUrl = vi.fn((hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`);

vi.mock("@/lib/horizon", () => ({
  fetchAccountBalances: (...args: unknown[]) => mockFetchAccountBalances(...args),
  explorerAccountUrl: (...args: unknown[]) => mockExplorerAccountUrl(...args),
  explorerTxUrl: (...args: unknown[]) => mockExplorerTxUrl(...args),
}));

vi.mock("lucide-react", () => ({
  Wallet: () => null,
  ExternalLink: () => null,
  Copy: () => <span data-testid="icon-copy" />,
  Check: () => <span data-testid="icon-check" />,
  ArrowDownLeft: () => null,
  ShieldCheck: () => null,
  RefreshCw: () => null,
}));

// Provide a stable clipboard implementation for jsdom
Object.defineProperty(navigator, "clipboard", {
  value: { writeText: vi.fn().mockResolvedValue(undefined) },
  writable: true,
});

// ---

beforeEach(() => {
  mockFetchAccountBalances.mockResolvedValue(null);
  vi.clearAllMocks();
});

describe("WithdrawFunds", () => {
  it("renders the payout wallet heading and payout address section", async () => {
    render(<WithdrawFunds walletAddress="GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN" />);

    expect(screen.getByRole("heading", { name: /your payout wallet/i })).toBeInTheDocument();
    expect(screen.getByText("Payout Address")).toBeInTheDocument();
    // Shortened address: first 6 chars + ... + last 4 chars
    expect(screen.getByText("GAAZI4...CCWN")).toBeInTheDocument();
  });

  it("renders the non-custodial banner", async () => {
    render(<WithdrawFunds walletAddress="GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN" />);

    expect(screen.getByText(/non-custodial/i)).toBeInTheDocument();
    expect(screen.getByText(/audioblocks never holds your funds/i)).toBeInTheDocument();
  });

  it("displays the provided availableBalance without fetching from Horizon", async () => {
    render(
      <WithdrawFunds
        walletAddress="GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN"
        availableBalance="250.00"
      />
    );

    expect(screen.getByText("XLM")).toBeInTheDocument();
    expect(screen.getByText("250.00")).toBeInTheDocument();
  });

  it("shows Horizon balances after a successful fetch", async () => {
    mockFetchAccountBalances.mockResolvedValue([
      { asset_type: "native", balance: "500.0000000" },
      { asset_type: "credit_alphanum4", asset_code: "USDC", balance: "12.5000000" },
    ]);

    render(<WithdrawFunds walletAddress="GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN" />);

    await waitFor(() => {
      expect(screen.getByText("XLM")).toBeInTheDocument();
      expect(screen.getByText("500.0000000")).toBeInTheDocument();
      expect(screen.getByText("USDC")).toBeInTheDocument();
    });
  });

  it("shows the unfunded message when Horizon returns null", async () => {
    mockFetchAccountBalances.mockResolvedValue(null);

    render(<WithdrawFunds walletAddress="GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN" />);

    await waitFor(() => {
      expect(
        screen.getByText(/account unfunded or no active asset balances/i)
      ).toBeInTheDocument();
    });
  });

  it("re-fetches balances when the Refresh button is clicked", async () => {
    mockFetchAccountBalances.mockResolvedValue([
      { asset_type: "native", balance: "10.0000000" },
    ]);

    render(<WithdrawFunds walletAddress="GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN" />);

    await waitFor(() => expect(mockFetchAccountBalances).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole("button", { name: /refresh balances/i }));

    await waitFor(() => expect(mockFetchAccountBalances).toHaveBeenCalledTimes(2));
  });

  it("copies the wallet address when Copy is clicked", async () => {
    render(<WithdrawFunds walletAddress="GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN" />);

    fireEvent.click(screen.getByRole("button", { name: /copy wallet address/i }));

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN"
    );

    await waitFor(() => expect(screen.getByText("Copied")).toBeInTheDocument());
  });

  it("renders the Move funds link pointing to freighter.app", () => {
    render(<WithdrawFunds walletAddress="GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN" />);

    const link = screen.getByRole("link", { name: /move funds using your stellar wallet/i });
    expect(link).toHaveAttribute("href", "https://www.freighter.app");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders the sample recent royalty payments", async () => {
    render(<WithdrawFunds walletAddress="GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN" />);

    expect(screen.getByText("Midnight Drive Streams")).toBeInTheDocument();
    expect(screen.getByText("+125.40 XLM")).toBeInTheDocument();
    expect(screen.getByText("Lagos Live Sessions Sales")).toBeInTheDocument();
    expect(screen.getByText("+98.75 XLM")).toBeInTheDocument();
  });

  it("renders the View account on StellarExpert link", async () => {
    render(<WithdrawFunds walletAddress="GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN" />);

    expect(
      screen.getByRole("link", { name: /view account on stellarexpert/i })
    ).toBeInTheDocument();
  });
});
