import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import PayoutHistory from "@/components/PayoutHistory";
import type { PayoutRecord } from "@/utils/artistPortal";

const mockDownloadCsv = vi.fn();
const mockExplorerTxUrl = vi.fn((hash: string) => `https://stellar.expert/explorer/public/tx/${hash}`);

vi.mock("@/utils/csv", () => ({
  escapeCsvValue: (v: string | number) => String(v),
  downloadCsv: (...args: unknown[]) => mockDownloadCsv(...args),
}));

vi.mock("@/lib/horizon", () => ({
  explorerTxUrl: (...args: unknown[]) => mockExplorerTxUrl(...args),
}));

const PAYOUTS: PayoutRecord[] = [
  {
    id: "p-4",
    date: "2026-05-01",
    amount: "125.4",
    source: "royalties",
    status: "completed",
    txHash: "a1b2c3",
  },
  { id: "p-3", date: "2026-04-24", amount: "80", source: "merch", status: "pending" },
  { id: "p-2", date: "2026-04-17", amount: "42.1234567", source: "withdrawal", status: "failed" },
  {
    id: "p-1",
    date: "2026-04-10",
    amount: "98.75",
    source: "royalties",
    status: "completed",
    txHash: "d4e5f6",
  },
];

describe("PayoutHistory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the heading, total completed payouts, and all rows newest-first", () => {
    render(<PayoutHistory payouts={PAYOUTS} />);

    expect(screen.getByRole("heading", { name: /royalties & payout history/i })).toBeInTheDocument();
    // completed: 125.4 + 98.75 = 224.15
    expect(screen.getByText("224.15 XLM")).toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    // header + 4 data rows
    expect(rows).toHaveLength(5);
    const bodyText = rows.slice(1).map((r) => r.textContent ?? "");
    expect(bodyText[0]).toContain("2026-05-01");
    expect(bodyText[bodyText.length - 1]).toContain("2026-04-10");
    expect(bodyText.join("")).toContain("Royalties");
    expect(bodyText.join("")).toContain("Merch");
    expect(bodyText.join("")).toContain("Withdrawal");
  });

  it("shows an empty state when there are no payouts", () => {
    render(<PayoutHistory payouts={[]} />);

    expect(screen.getByText("No payouts to show.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("0 XLM")).toBeInTheDocument();
  });

  it("filters rows by status via the Status select", () => {
    render(<PayoutHistory payouts={PAYOUTS} />);
    const select = screen.getByLabelText("Status");
    expect(select).toHaveValue("all");

    fireEvent.change(select, { target: { value: "completed" } });
    let rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(3); // header + 2 completed
    expect(screen.getAllByText("completed")).toHaveLength(2);

    fireEvent.change(select, { target: { value: "pending" } });
    rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(2); // header + 1 pending
    expect(screen.getByText("80 XLM")).toBeInTheDocument();

    fireEvent.change(select, { target: { value: "failed" } });
    rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(2);
    expect(screen.getByText("42.1234567 XLM")).toBeInTheDocument();

    fireEvent.change(select, { target: { value: "all" } });
    expect(screen.getAllByRole("row")).toHaveLength(5);
  });

  it("links transactions to the explorer and shows a dash without a hash", () => {
    render(<PayoutHistory payouts={PAYOUTS} />);

    const links = screen.getAllByRole("link", { name: "View" });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute(
      "href",
      "https://stellar.expert/explorer/public/tx/a1b2c3",
    );
    expect(links[0]).toHaveAttribute("target", "_blank");
    expect(links[0].getAttribute("rel")).toContain("noopener");

    expect(screen.getAllByText("—")).toHaveLength(2);
  });

  it("exports the currently filtered rows as CSV", () => {
    render(<PayoutHistory payouts={PAYOUTS} />);

    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "completed" } });
    fireEvent.click(screen.getByRole("button", { name: /export csv/i }));

    expect(mockDownloadCsv).toHaveBeenCalledTimes(1);
    const [content, filename] = mockDownloadCsv.mock.calls[0];
    expect(String(filename)).toMatch(/^payouts_\d{4}-\d{2}\.csv$/);
    expect(String(content)).toContain("Date,Amount,Asset,Source,Status,Transaction Hash,Explorer URL");
    expect(String(content)).toContain("125.4");
    expect(String(content)).toContain("98.75");
    expect(String(content)).not.toContain("80,");
  });

  it("invokes window.print for the print action", () => {
    const print = vi.fn();
    window.print = print;
    render(<PayoutHistory payouts={PAYOUTS} />);

    fireEvent.click(screen.getByRole("button", { name: /print/i }));
    expect(print).toHaveBeenCalledTimes(1);
  });

  it("exposes an associated label for the status filter and scoped column headers", () => {
    render(<PayoutHistory payouts={PAYOUTS} />);

    const select = screen.getByLabelText("Status");
    expect(select.tagName).toBe("SELECT");

    const columnHeaders = screen.getAllByRole("columnheader");
    expect(columnHeaders.map((th) => th.textContent)).toEqual([
      "Date",
      "Source",
      "Amount",
      "Status",
      "Transaction",
    ]);
    for (const th of columnHeaders) {
      expect(th).toHaveAttribute("scope", "col");
    }
  });

  it("keeps the export filename stable within the same month", async () => {
    const now = new Date(2026, 4, 15); // May 2026
    vi.useFakeTimers({ now });
    vi.setSystemTime(now);

    render(<PayoutHistory payouts={PAYOUTS} />);
    fireEvent.click(screen.getByRole("button", { name: /export csv/i }));

    await waitFor(() => expect(mockDownloadCsv).toHaveBeenCalled());
    expect(mockDownloadCsv.mock.calls[0][1]).toBe("payouts_2026-05.csv");
    vi.useRealTimers();
  });
});
