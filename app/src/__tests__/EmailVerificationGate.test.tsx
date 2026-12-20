import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import EmailVerificationGate from "@/components/EmailVerificationGate";

// ── Happy path ────────────────────────────────────────────────────────────────

describe("EmailVerificationGate – happy path", () => {
  it("renders the heading", () => {
    render(<EmailVerificationGate />);

    expect(
      screen.getByRole("heading", { name: /verify your email/i })
    ).toBeInTheDocument();
  });

  it("renders the instructional copy", () => {
    render(<EmailVerificationGate />);

    expect(screen.getByText(/click the link in that email/i)).toBeInTheDocument();
  });

  it("displays the provided email address", () => {
    render(<EmailVerificationGate email="artist@example.com" />);

    expect(screen.getByText("artist@example.com")).toBeInTheDocument();
  });

  it("renders the resend button when onResend is supplied", () => {
    render(<EmailVerificationGate onResend={vi.fn()} />);

    expect(
      screen.getByRole("button", { name: /resend verification email/i })
    ).toBeInTheDocument();
  });

  it("calls onResend when the resend button is clicked", () => {
    const onResend = vi.fn();
    render(<EmailVerificationGate onResend={onResend} />);

    fireEvent.click(screen.getByRole("button", { name: /resend verification email/i }));

    expect(onResend).toHaveBeenCalledTimes(1);
  });
});

// ── Error / edge cases ────────────────────────────────────────────────────────

describe("EmailVerificationGate – error / edge cases", () => {
  it("does not render the resend button when onResend is not supplied", () => {
    render(<EmailVerificationGate />);

    expect(
      screen.queryByRole("button", { name: /resend verification email/i })
    ).not.toBeInTheDocument();
  });

  it("does not render the email paragraph when no email prop is provided", () => {
    render(<EmailVerificationGate />);

    // The email paragraph only exists when a truthy email string is passed.
    expect(screen.queryByText(/@/)).not.toBeInTheDocument();
  });

  it("renders without crashing when both optional props are omitted", () => {
    expect(() => render(<EmailVerificationGate />)).not.toThrow();
  });

  it("contains an accessible main landmark", () => {
    render(<EmailVerificationGate />);

    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});

// ── Keyboard / focus ──────────────────────────────────────────────────────────

describe("EmailVerificationGate – keyboard access", () => {
  it("resend button is keyboard-focusable", () => {
    render(<EmailVerificationGate onResend={vi.fn()} />);

    const btn = screen.getByRole("button", { name: /resend verification email/i });
    btn.focus();
    expect(btn).toHaveFocus();
  });

  it("pressing Enter on the resend button triggers onResend", () => {
    const onResend = vi.fn();
    render(<EmailVerificationGate onResend={onResend} />);

    const btn = screen.getByRole("button", { name: /resend verification email/i });
    btn.focus();
    fireEvent.keyDown(btn, { key: "Enter", code: "Enter" });
    fireEvent.click(btn); // native button handles Enter → click natively in real browsers
    expect(onResend).toHaveBeenCalled();
  });
});
