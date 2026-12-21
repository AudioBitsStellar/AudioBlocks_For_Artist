import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { axe } from "vitest-axe";
import SessionWarningModal from "@/components/shared/SessionWarningModal";

describe("SessionWarningModal", () => {
  it("does not render when closed", () => {
    render(
      <SessionWarningModal
        isOpen={false}
        secondsRemaining={60}
        onExtend={vi.fn()}
        onLogout={vi.fn()}
      />
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("renders the countdown and both actions when open", () => {
    render(
      <SessionWarningModal
        isOpen={true}
        secondsRemaining={125}
        onExtend={vi.fn()}
        onLogout={vi.fn()}
      />
    );

    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText("Session Expiring Soon")).toBeInTheDocument();
    expect(screen.getByTestId("session-countdown")).toHaveTextContent("2m 05s");
    expect(screen.getByRole("button", { name: /stay signed in/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign out/i })).toBeInTheDocument();
  });

  it("formats sub-minute countdowns as seconds only", () => {
    render(
      <SessionWarningModal
        isOpen={true}
        secondsRemaining={9}
        onExtend={vi.fn()}
        onLogout={vi.fn()}
      />
    );
    expect(screen.getByTestId("session-countdown")).toHaveTextContent("9s");
  });

  it("clamps a negative or fractional seconds value to a non-negative whole number", () => {
    render(
      <SessionWarningModal
        isOpen={true}
        secondsRemaining={-5.7}
        onExtend={vi.fn()}
        onLogout={vi.fn()}
      />
    );
    expect(screen.getByTestId("session-countdown")).toHaveTextContent("0s");
  });

  it("calls onExtend when 'Stay signed in' is clicked", () => {
    const onExtend = vi.fn();
    render(
      <SessionWarningModal
        isOpen={true}
        secondsRemaining={60}
        onExtend={onExtend}
        onLogout={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /stay signed in/i }));
    expect(onExtend).toHaveBeenCalledTimes(1);
  });

  it("calls onLogout when 'Sign out' is clicked", () => {
    const onLogout = vi.fn();
    render(
      <SessionWarningModal
        isOpen={true}
        secondsRemaining={60}
        onExtend={vi.fn()}
        onLogout={onLogout}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it("disables both actions and shows an 'Extending…' label while refreshing", () => {
    render(
      <SessionWarningModal
        isOpen={true}
        secondsRemaining={60}
        onExtend={vi.fn()}
        onLogout={vi.fn()}
        isRefreshing={true}
      />
    );

    expect(screen.getByRole("button", { name: /extending…/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /sign out/i })).toBeDisabled();
  });

  it("has no detectable accessibility violations when open", async () => {
    const { container } = render(
      <SessionWarningModal
        isOpen={true}
        secondsRemaining={60}
        onExtend={vi.fn()}
        onLogout={vi.fn()}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
