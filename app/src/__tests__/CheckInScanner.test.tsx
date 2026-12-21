import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { axe } from "vitest-axe";
import { toast } from "sonner";
import CheckInScanner from "@/components/events/CheckInScanner";

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}));

// Mocked (rather than driven via `vi.stubEnv`) because this module's real
// `featureFlags.useMockEvents` getter lives in a file with unrelated,
// pre-existing invalid syntax further down that breaks esbuild's transform
// for any test importing it directly.
const mockFeatureFlags = vi.hoisted(() => ({ useMockEvents: false }));
vi.mock("@/lib/featureFlags", () => ({ featureFlags: mockFeatureFlags }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("CheckInScanner (real/non-mock mode)", () => {
  function renderScanner() {
    mockFeatureFlags.useMockEvents = false;
    return render(<CheckInScanner eventId="evt-1" />);
  }

  it("shows a preview notice and zeroed stats when ticketing has no real data yet", () => {
    renderScanner();

    const notice = screen.getByRole("alert");
    expect(notice).toHaveTextContent(/Ticketing is in preview/);
    expect(screen.queryByTestId("mock-data-badge")).not.toBeInTheDocument();
    expect(screen.getAllByText("0")).toHaveLength(3);
  });

  it("does not show the mock-mode quick-test buttons or recent check-ins", () => {
    renderScanner();

    expect(screen.queryByText("Quick test:")).not.toBeInTheDocument();
    expect(screen.queryByText("Recent Check-ins")).not.toBeInTheDocument();
  });

  it("treats a manually entered ticket as invalid, since there is no real backend yet", async () => {
    renderScanner();

    fireEvent.change(screen.getByPlaceholderText("Enter ticket ID manually"), {
      target: { value: "TICKET-001" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Check In" }));

    await waitFor(() => expect(screen.getByText("Invalid Ticket")).toBeInTheDocument());
    expect(toast.error).toHaveBeenCalledWith("Invalid ticket: TICKET-001");
  });

  it("keeps the Checked In stat at 0, since there is no real backend yet", () => {
    renderScanner();
    // Non-mock mode always resolves a scan to "invalid" (no backend yet), so
    // the displayed "Checked In" count stays at 0 regardless of scan attempts.
    const checkedInLabel = screen.getByText("Checked In");
    const checkedInValue = checkedInLabel.closest("div")?.parentElement?.querySelector("p");
    expect(checkedInValue).toHaveTextContent("0");
  });

  it("disables the Check In button until the field has a non-blank value", () => {
    renderScanner();

    const button = screen.getByRole("button", { name: "Check In" });
    expect(button).toBeDisabled();

    const input = screen.getByPlaceholderText("Enter ticket ID manually");
    fireEvent.change(input, { target: { value: "   " } });
    expect(button).toBeDisabled();

    fireEvent.change(input, { target: { value: "TICKET-009" } });
    expect(button).not.toBeDisabled();
  });

  it("clears the manual input after submitting", () => {
    renderScanner();

    const input = screen.getByPlaceholderText("Enter ticket ID manually") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "TICKET-009" } });
    fireEvent.click(screen.getByRole("button", { name: "Check In" }));

    expect(input.value).toBe("");
  });

  it("has no axe violations", async () => {
    const { container } = renderScanner();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("CheckInScanner (mock mode)", () => {
  function renderScanner() {
    mockFeatureFlags.useMockEvents = true;
    return render(<CheckInScanner eventId="evt-1" />);
  }

  it("shows the sample-data badge and the fixture stats", async () => {
    renderScanner();

    expect(screen.getByTestId("mock-data-badge")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("500")).toBeInTheDocument());
    expect(screen.getByText("127")).toBeInTheDocument();
    expect(screen.getByText("373")).toBeInTheDocument();
  });

  it("offers quick-test buttons and recent check-ins", async () => {
    renderScanner();

    await waitFor(() => expect(screen.getByText("Quick test:")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "TICKET-001" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "TICKET-003" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "FAKE-001" })).toBeInTheDocument();
    expect(screen.getByText("Recent Check-ins")).toBeInTheDocument();
    expect(screen.getByText("Maria Garcia")).toBeInTheDocument();
  });

  it("shows a valid result and a success toast for a known ticket", async () => {
    renderScanner();

    await waitFor(() => expect(screen.getByText("Quick test:")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "TICKET-001" }));

    await waitFor(() => expect(screen.getByText("Valid Ticket")).toBeInTheDocument(), {
      timeout: 2000,
    });
    expect(screen.getByText("Alice Johnson")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Checked in: Alice Johnson");
  });

  it("shows an invalid result and an error toast for an unknown ticket", async () => {
    renderScanner();

    await waitFor(() => expect(screen.getByText("Quick test:")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "FAKE-001" }));

    await waitFor(() => expect(screen.getByText("Invalid Ticket")).toBeInTheDocument(), {
      timeout: 2000,
    });
    expect(toast.error).toHaveBeenCalledWith("Invalid ticket: FAKE-001");
  });

  it("warns on a ticket that was already checked in", async () => {
    renderScanner();

    await waitFor(() => expect(screen.getByText("Quick test:")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "TICKET-003" }));

    await waitFor(() => expect(screen.getByText("Already Checked In")).toBeInTheDocument(), {
      timeout: 2000,
    });
    expect(toast.warning).toHaveBeenCalledWith("Already checked in: Carol White");
  });

  it("shows a scanning indicator while a check-in is in flight", async () => {
    renderScanner();

    await waitFor(() => expect(screen.getByText("Quick test:")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "TICKET-001" }));

    expect(screen.getByRole("button", { name: "TICKET-001" })).toBeDisabled();
    await waitFor(() => expect(screen.getByText("Valid Ticket")).toBeInTheDocument(), {
      timeout: 2000,
    });
  });

  it("has no axe violations once fixtures have loaded", async () => {
    const { container } = renderScanner();
    await waitFor(() => expect(screen.getByText("Quick test:")).toBeInTheDocument());
    expect(await axe(container)).toHaveNoViolations();
  });
});
