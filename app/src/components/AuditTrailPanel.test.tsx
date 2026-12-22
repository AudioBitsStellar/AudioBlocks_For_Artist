import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import AuditTrailPanel from "./AuditTrailPanel";
import type {
  AuditAction,
  AuditLogEntry,
  AuditLogFilter,
} from "@/services/auditLogService";

// Every dependency that leaves the component is mocked: the audit log hook
// and its service module (storage-backed today, backend-backed tomorrow) and
// the toast notifications. No network, DB or wallet code runs in this file.
const mocks = vi.hoisted(() => ({
  useAuditLog: vi.fn(),
  queryAuditLog: vi.fn(),
  exportAuditLogCsv: vi.fn(),
  exportAuditLogJson: vi.fn(),
  describeAuditEntry: vi.fn(),
}));

vi.mock("@/hooks/useAuditLog", () => ({
  useAuditLog: mocks.useAuditLog,
}));

vi.mock("@/services/auditLogService", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/auditLogService")>();
  return {
    ...actual,
    describeAuditEntry: mocks.describeAuditEntry,
    queryAuditLog: mocks.queryAuditLog,
    exportAuditLogCsv: mocks.exportAuditLogCsv,
    exportAuditLogJson: mocks.exportAuditLogJson,
  };
});

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const ADA = { id: "self", name: "Ada Artist", role: "owner" as const };

function entry(
  overrides: Pick<AuditLogEntry, "id" | "action"> & Partial<AuditLogEntry>
): AuditLogEntry {
  return {
    id: overrides.id,
    at: Date.UTC(2026, 11, 21, 9, 30),
    workspace: "artist",
    actor: ADA,
    action: overrides.action,
    outcome: "success",
    ...overrides,
  };
}

function memberEntry(id: string, outcome: "success" | "denied" = "success"): AuditLogEntry {
  return entry({
    id,
    action: "member.invited",
    outcome,
    targetName: "bo@studio.com",
    actor: outcome === "denied" ? { id: "m-1", name: "Bo Manager", role: "manager" } : ADA,
    at: Date.UTC(2026, 11, 21, 9, 30) + Number(id.slice(-2)) * 1000,
  });
}

// Mirrors the service's own matching rules closely enough for the panel's
// filters: an action whitelist plus an outcome.
function applyFilter(
  log: Array<AuditLogEntry>,
  filter: AuditLogFilter = {}
): Array<AuditLogEntry> {
  return log.filter(
    (row) =>
      (!filter.action ||
        (Array.isArray(filter.action) ? filter.action : [filter.action]).includes(row.action)) &&
      (!filter.outcome || row.outcome === filter.outcome)
  );
}

let trail: Array<AuditLogEntry> = [];
let totals: Array<AuditLogEntry> = [];

const CONTENT_ACTIONS: Array<AuditAction> = [
  "content.created",
  "content.updated",
  "content.deleted",
];
const MEMBER_ACTIONS: Array<AuditAction> = [
  "member.invited",
  "member.joined",
  "member.invite_revoked",
  "member.role_changed",
  "member.removed",
];

const createObjectURL = vi.fn(() => "blob:audioblocks-audit");
const revokeObjectURL = vi.fn();
const originalCreateObjectURL = Object.getOwnPropertyDescriptor(window.URL, "createObjectURL");
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(window.URL, "revokeObjectURL");
let anchorClicks: Array<string> = [];

beforeEach(() => {
  trail = [];
  totals = [];
  anchorClicks = [];
  mocks.useAuditLog.mockReset();
  mocks.queryAuditLog.mockReset();
  mocks.exportAuditLogCsv.mockReset();
  mocks.exportAuditLogJson.mockReset();
  mocks.describeAuditEntry.mockReset();

  // The unfiltered call (total count) and the filtered call are told apart by
  // the presence of the filter argument, exactly how the component calls them.
  mocks.useAuditLog.mockImplementation((filter?: AuditLogFilter) =>
    filter === undefined ? totals : applyFilter(trail, filter)
  );
  mocks.queryAuditLog.mockImplementation((filter?: AuditLogFilter) =>
    applyFilter(trail, filter ?? {})
  );
  mocks.describeAuditEntry.mockImplementation(
    (row: AuditLogEntry) =>
      `${row.actor.name} did ${row.action}${row.outcome === "denied" ? " — denied" : ""}`
  );
  mocks.exportAuditLogCsv.mockImplementation((rows: Array<AuditLogEntry>) => `csv:${rows.length}`);
  mocks.exportAuditLogJson.mockImplementation((rows: Array<AuditLogEntry>) => `json:${rows.length}`);

  Object.defineProperty(window.URL, "createObjectURL", {
    value: createObjectURL,
    configurable: true,
  });
  Object.defineProperty(window.URL, "revokeObjectURL", {
    value: revokeObjectURL,
    configurable: true,
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function captureDownload(
    this: HTMLAnchorElement
  ) {
    anchorClicks.push(this.getAttribute("download") ?? "");
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  if (originalCreateObjectURL) {
    Object.defineProperty(window.URL, "createObjectURL", originalCreateObjectURL);
  } else {
    Reflect.deleteProperty(window.URL, "createObjectURL");
  }
  if (originalRevokeObjectURL) {
    Object.defineProperty(window.URL, "revokeObjectURL", originalRevokeObjectURL);
  } else {
    Reflect.deleteProperty(window.URL, "revokeObjectURL");
  }
});

describe("AuditTrailPanel", () => {
  it("renders the heading, retention copy, and one row per entry from the hook", () => {
    trail = [
      memberEntry("row-01"),
      entry({ id: "row-02", action: "content.created", targetName: "Track 1" }),
      entry({
        id: "row-03",
        action: "member.removed",
        outcome: "denied",
        actor: { id: "m-1", name: "Bo Manager", role: "manager" },
        targetName: "cy@studio.com",
      }),
    ];
    totals = trail;

    const { container } = render(<AuditTrailPanel />);

    expect(screen.getByRole("heading", { name: /activity log/i })).toBeInTheDocument();
    // MAX_AUDIT_ENTRIES is re-exported from the (partially mocked) service.
    expect(screen.getByText(/keeps the last 200 events/i)).toBeInTheDocument();

    const list = screen.getByRole("list", { name: "Team activity" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(3);

    expect(rows[0]).toHaveTextContent("Ada Artist did member.invited");
    // Denied attempts stay visible: they are the rows an artist reads first.
    expect(rows[2]).toHaveTextContent("Bo Manager did member.removed — denied");

    const stamp = rows[0].querySelector("time");
    expect(stamp).toHaveAttribute("dateTime", "2026-12-21T09:30:01.000Z");
    expect(container.querySelector('[role="status"]')).not.toBeInTheDocument();
  });

  it("shows the empty state instead of a list when nothing matches yet", () => {
    trail = [];
    totals = [];

    render(<AuditTrailPanel />);

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(/no matching events yet/i);
    expect(screen.queryByRole("list", { name: "Team activity" })).not.toBeInTheDocument();
  });

  it("passes the selected group and outcome to the hook and narrows the rows", async () => {
    const user = userEvent.setup();
    trail = [
      memberEntry("row-01"),
      memberEntry("row-02", "denied"),
      entry({ id: "row-03", action: "content.updated", outcome: "denied" }),
      entry({ id: "row-04", action: "settings.updated" }),
    ];
    totals = trail;
    render(<AuditTrailPanel />);

    // Team access group only.
    await user.selectOptions(screen.getByLabelText(/^show$/i), "member");
    let list = screen.getByRole("list", { name: "Team activity" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(mocks.useAuditLog).toHaveBeenLastCalledWith({ action: MEMBER_ACTIONS });

    // ...combined with "Allowed only".
    await user.selectOptions(screen.getByLabelText(/^result$/i), "success");
    list = screen.getByRole("list", { name: "Team activity" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent("Ada Artist did member.invited");
    expect(mocks.useAuditLog).toHaveBeenLastCalledWith({
      action: MEMBER_ACTIONS,
      outcome: "success",
    });
  });

  it("filters to blocked attempts only", async () => {
    const user = userEvent.setup();
    trail = [memberEntry("row-01"), memberEntry("row-02", "denied"), entry({ id: "row-03", action: "content.updated", outcome: "denied" })];
    totals = trail;
    render(<AuditTrailPanel />);

    await user.selectOptions(screen.getByLabelText(/^result$/i), "denied");

    const rows = within(screen.getByRole("list", { name: "Team activity" })).getAllByRole(
      "listitem"
    );
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row).toHaveTextContent(/— denied/u);
    }
  });

  it("falls back to the empty state when a group matches nothing", async () => {
    const user = userEvent.setup();
    trail = [memberEntry("row-01")];
    totals = trail;
    render(<AuditTrailPanel />);

    await user.selectOptions(screen.getByLabelText(/^show$/i), "content");

    expect(screen.getByText(/no matching events yet/i)).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Team activity" })).not.toBeInTheDocument();
    // The hook was still asked for exactly the content actions.
    expect(mocks.useAuditLog).toHaveBeenLastCalledWith({ action: CONTENT_ACTIONS });
  });

  it("exports the filtered rows as CSV when the button is activated with Enter", async () => {
    const user = userEvent.setup();
    trail = [memberEntry("row-01"), entry({ id: "row-02", action: "content.updated", outcome: "denied" })];
    totals = trail;
    render(<AuditTrailPanel />);

    await user.selectOptions(screen.getByLabelText(/^result$/i), "denied");
    const csvButton = screen.getByRole("button", { name: /export csv/i });
    csvButton.focus();
    await user.keyboard("{Enter}");

    const expectedRows = [trail[0], trail[1]].filter((row) => row.outcome === "denied");
    expect(mocks.exportAuditLogCsv).toHaveBeenCalledTimes(1);
    expect(mocks.exportAuditLogCsv).toHaveBeenCalledWith(expectedRows);
    expect(mocks.exportAuditLogJson).not.toHaveBeenCalled();

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("text/csv;charset=utf-8");
    expect(anchorClicks[0]).toMatch(/^audioblocks-audit-\d{4}-\d{2}-\d{2}\.csv$/);

    expect(toast.success).toHaveBeenCalledWith("Exported 1 audit entry");
    expect(toast.error).not.toHaveBeenCalled();

    // The blob URL is released after the download click.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:audioblocks-audit");
  });

  it("exports the filtered rows as JSON when the button is activated with Space", async () => {
    const user = userEvent.setup();
    trail = [
      memberEntry("row-01"),
      entry({ id: "row-02", action: "content.created", targetName: "Track 1" }),
    ];
    totals = trail;
    render(<AuditTrailPanel />);

    const jsonButton = screen.getByRole("button", { name: /export json/i });
    jsonButton.focus();
    await user.keyboard(" ");

    expect(mocks.exportAuditLogJson).toHaveBeenCalledTimes(1);
    expect(mocks.exportAuditLogJson).toHaveBeenCalledWith(trail);
    expect(mocks.exportAuditLogCsv).not.toHaveBeenCalled();

    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(blob.type).toBe("application/json");
    expect(anchorClicks[0]).toMatch(/^audioblocks-audit-\d{4}-\d{2}-\d{2}\.json$/);
    expect(toast.success).toHaveBeenCalledWith("Exported 2 audit entries");
  });

  it("refuses to export a view that matches nothing", async () => {
    const user = userEvent.setup();
    trail = [memberEntry("row-01")];
    totals = trail;
    render(<AuditTrailPanel />);

    await user.selectOptions(screen.getByLabelText(/^show$/i), "settings");
    await user.click(screen.getByRole("button", { name: /export csv/i }));

    expect(toast.error).toHaveBeenCalledWith("Nothing to export for this filter.");
    expect(mocks.exportAuditLogCsv).not.toHaveBeenCalled();
    expect(mocks.exportAuditLogJson).not.toHaveBeenCalled();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it("exposes the export buttons and both filters in the keyboard tab order", async () => {
    const user = userEvent.setup();
    trail = [memberEntry("row-01")];
    totals = trail;
    render(<AuditTrailPanel />);

    await user.tab();
    expect(screen.getByRole("button", { name: /export csv/i })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: /export json/i })).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText(/^show$/i)).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText(/^result$/i)).toHaveFocus();
  });

  it("pages long trails at the default limit of 12 and reports the totals", () => {
    trail = Array.from({ length: 13 }, (_, index) =>
      entry({ id: `row-${String(index).padStart(2, "0")}`, action: "settings.updated" })
    );
    totals = Array.from({ length: 40 }, (_, index) => entry({ id: `t-${index}`, action: "settings.updated" }));

    render(<AuditTrailPanel />);

    const list = screen.getByRole("list", { name: "Team activity" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(12);
    expect(
      screen.getByText(/Showing the newest 12 of 13 matching events \(40 recorded in total\)/)
    ).toBeInTheDocument();
  });

  it("honours a custom limit prop", () => {
    trail = [
      memberEntry("row-01"),
      memberEntry("row-02"),
      memberEntry("row-03"),
    ];
    totals = trail;

    render(<AuditTrailPanel limit={1} />);

    const rows = within(screen.getByRole("list", { name: "Team activity" })).getAllByRole(
      "listitem"
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent("Ada Artist did member.invited");
    expect(
      screen.getByText(/Showing the newest 1 of 3 matching events \(3 recorded in total\)/)
    ).toBeInTheDocument();
  });
});
