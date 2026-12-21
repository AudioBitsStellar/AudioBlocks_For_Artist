import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { axe } from "vitest-axe";
import TransactionHistoryViewer from "@/components/common/wallet/TransactionHistoryViewer";
import { fetchAccountTransactions, type HorizonTransaction } from "@/lib/horizon";
import { useStellarWallet } from "@/components/common/wallet/useStellarWallet";

vi.mock("@/lib/horizon", () => ({
  fetchAccountTransactions: vi.fn(),
  explorerTxUrl: vi.fn((hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`),
}));

vi.mock("@/components/common/wallet/useStellarWallet", () => ({
  useStellarWallet: vi.fn(),
}));

const mockedFetch = vi.mocked(fetchAccountTransactions);
const mockedUseWallet = vi.mocked(useStellarWallet);

const ADDRESS = "GABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890ABCDEFGHIJKLMNOPQR";

const successfulTx: HorizonTransaction = {
  id: "tx-1",
  hash: "abcdefghijklmnopqrstuvwxyz0123456789",
  created_at: "2026-01-01T12:00:00Z",
  source_account: ADDRESS,
  successful: true,
  operation_count: 2,
  fee_charged: "100",
};

const failedTx: HorizonTransaction = {
  id: "tx-2",
  hash: "zyxwvutsrqponmlkjihgfedcba9876543210",
  created_at: "2026-01-02T08:30:00Z",
  source_account: ADDRESS,
  successful: false,
  operation_count: 1,
  fee_charged: "100",
};

function connectedWallet() {
  return {
    address: ADDRESS,
    isConnecting: false,
    connect: vi.fn(),
    restore: vi.fn(),
    disconnect: vi.fn(),
    signAndSubmit: vi.fn(),
    connectionFailure: null,
    connectionFailureMessage: "",
  };
}

describe("TransactionHistoryViewer (#934)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseWallet.mockReturnValue(connectedWallet());
  });

  it("renders nothing when no wallet is connected", () => {
    mockedUseWallet.mockReturnValue({ ...connectedWallet(), address: null });

    const { container } = render(<TransactionHistoryViewer />);

    expect(container).toBeEmptyDOMElement();
    expect(mockedFetch).not.toHaveBeenCalled();
  });

  it("shows a loading state while the first fetch is in flight", () => {
    mockedFetch.mockReturnValue(new Promise(() => {}));

    render(<TransactionHistoryViewer />);

    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("fetches with the connected address and default limit", async () => {
    mockedFetch.mockResolvedValue([]);

    render(<TransactionHistoryViewer />);

    await waitFor(() => expect(mockedFetch).toHaveBeenCalledWith(ADDRESS, 10));
  });

  it("respects a custom limit prop", async () => {
    mockedFetch.mockResolvedValue([]);

    render(<TransactionHistoryViewer limit={5} />);

    await waitFor(() => expect(mockedFetch).toHaveBeenCalledWith(ADDRESS, 5));
  });

  it("lists transactions with their status, hash, date and explorer link", async () => {
    mockedFetch.mockResolvedValue([successfulTx, failedTx]);

    render(<TransactionHistoryViewer />);

    expect(await screen.findByText(/abcdefgh/)).toBeInTheDocument();
    expect(screen.getByText(/zyxwvuts/)).toBeInTheDocument();
    expect(screen.getByText(/2 ops/)).toBeInTheDocument();
    expect(screen.getByText(/1 op(?!s)/)).toBeInTheDocument();

    const links = screen.getAllByRole("link", { name: /view on stellar.expert/i });
    expect(links[0]).toHaveAttribute(
      "href",
      `https://stellar.expert/explorer/testnet/tx/${successfulTx.hash}`
    );
    expect(links[0]).toHaveAttribute("target", "_blank");
    expect(links[0]).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("shows an error message when the fetch fails", async () => {
    mockedFetch.mockRejectedValue(new Error("Horizon returned 500"));

    render(<TransactionHistoryViewer />);

    expect(await screen.findByText("Horizon returned 500")).toBeInTheDocument();
  });

  it("shows an empty state when there are no transactions", async () => {
    mockedFetch.mockResolvedValue([]);

    render(<TransactionHistoryViewer />);

    expect(await screen.findByText("No transactions yet.")).toBeInTheDocument();
  });

  it("refetches when the refresh button is clicked", async () => {
    mockedFetch.mockResolvedValue([successfulTx]);

    render(<TransactionHistoryViewer />);
    await screen.findByText(/abcdefgh/);

    fireEvent.click(screen.getByLabelText("Refresh transaction history"));

    await waitFor(() => expect(mockedFetch).toHaveBeenCalledTimes(2));
  });

  it("has no accessibility violations once loaded", async () => {
    mockedFetch.mockResolvedValue([successfulTx, failedTx]);

    const { container } = render(<TransactionHistoryViewer />);
    await screen.findByText(/abcdefgh/);

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
