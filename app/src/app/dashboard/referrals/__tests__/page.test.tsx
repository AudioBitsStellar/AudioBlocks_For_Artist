import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import ReferralProgramPage from "../page";

const { mockToast } = vi.hoisted(() => ({
  mockToast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("sonner", () => ({ toast: mockToast }));

describe("ReferralProgramPage", () => {
  const originalClipboard = navigator.clipboard;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: originalClipboard,
      configurable: true,
      writable: true,
    });
  });

  it("renders the heading and referral link input (happy path)", () => {
    render(<ReferralProgramPage />);

    expect(screen.getByRole("heading", { name: "Referral Program" })).toBeInTheDocument();
    const input = screen.getByLabelText("Your referral link") as HTMLInputElement;
    expect(input).toBeInTheDocument();
    expect(input.value).toContain("artist123");
  });

  it("copies the referral link and shows a success toast when Copy Link is clicked", async () => {
    // userEvent.setup() replaces navigator.clipboard with its own stub, so the
    // clipboard mock must be installed after setup() runs, not before.
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
      writable: true,
    });
    render(<ReferralProgramPage />);

    await user.click(screen.getByRole("button", { name: "Copy referral link" }));

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining("artist123")
    );
    expect(mockToast.success).toHaveBeenCalledWith("Link copied to clipboard");
    expect(screen.getByText("Copied!")).toBeInTheDocument();
  });

  it("shows an error message and toast when copying fails (error path)", async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
      configurable: true,
      writable: true,
    });
    render(<ReferralProgramPage />);

    await user.click(screen.getByRole("button", { name: "Copy referral link" }));

    expect(mockToast.error).toHaveBeenCalledWith(
      "Failed to copy. Please select and copy manually."
    );
    expect(
      screen.getByText("Copy failed. Click the link above to select and copy manually.")
    ).toBeInTheDocument();
  });

  it("does not render the Share button when the Web Share API is unavailable (edge case)", () => {
    render(<ReferralProgramPage />);
    expect(screen.queryByRole("button", { name: "Share referral link" })).not.toBeInTheDocument();
  });

  it("renders the Share button when the Web Share API is available (edge case)", () => {
    Object.defineProperty(navigator, "share", {
      value: vi.fn().mockResolvedValue(undefined),
      configurable: true,
      writable: true,
    });

    render(<ReferralProgramPage />);
    expect(screen.getByRole("button", { name: "Share referral link" })).toBeInTheDocument();

    // @ts-expect-error - cleaning up a test-only global
    delete navigator.share;
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = render(<ReferralProgramPage />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
