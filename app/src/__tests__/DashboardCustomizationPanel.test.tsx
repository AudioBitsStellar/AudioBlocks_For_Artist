import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import DashboardCustomizationPanel from "@/components/DashboardCustomizationPanel";
import {
  DashboardCustomizationProvider,
  type DashboardWidget,
  type DashboardTheme,
} from "@/context/DashboardCustomizationContext";

// ── Helpers ──────────────────────────────────────────────────────────────────

function renderWithProvider(ui: React.ReactElement) {
  return render(
    <DashboardCustomizationProvider>{ui}</DashboardCustomizationProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

// ── Panel open / close ────────────────────────────────────────────────────────

describe("DashboardCustomizationPanel – open / close", () => {
  it("renders only the trigger button when closed", () => {
    renderWithProvider(<DashboardCustomizationPanel />);

    expect(
      screen.getByRole("button", { name: /customize dashboard/i })
    ).toBeInTheDocument();
    expect(screen.queryByText("Customize Dashboard")).not.toBeInTheDocument();
  });

  it("opens the panel when the trigger button is clicked", () => {
    renderWithProvider(<DashboardCustomizationPanel />);

    fireEvent.click(screen.getByRole("button", { name: /customize dashboard/i }));

    expect(screen.getByText("Customize Dashboard")).toBeInTheDocument();
  });

  it("closes the panel when the close button is clicked", () => {
    renderWithProvider(<DashboardCustomizationPanel />);
    fireEvent.click(screen.getByRole("button", { name: /customize dashboard/i }));

    fireEvent.click(screen.getByRole("button", { name: /close customization panel/i }));

    expect(screen.queryByText("Customize Dashboard")).not.toBeInTheDocument();
  });

  it("closes the panel when the backdrop overlay is clicked", () => {
    renderWithProvider(<DashboardCustomizationPanel />);
    fireEvent.click(screen.getByRole("button", { name: /customize dashboard/i }));

    // The overlay sits behind the panel as a sibling; clicking it triggers onClose.
    const overlay = document.querySelector(".fixed.inset-0 > .absolute.inset-0") as HTMLElement;
    expect(overlay).not.toBeNull();
    fireEvent.click(overlay);

    expect(screen.queryByText("Customize Dashboard")).not.toBeInTheDocument();
  });
});

// ── Widget list ───────────────────────────────────────────────────────────────

describe("DashboardCustomizationPanel – widget list", () => {
  it("renders all default widget labels inside the open panel", () => {
    renderWithProvider(<DashboardCustomizationPanel />);
    fireEvent.click(screen.getByRole("button", { name: /customize dashboard/i }));

    expect(screen.getByText("Overview KPI Cards")).toBeInTheDocument();
    expect(screen.getByText("Earnings & Royalties")).toBeInTheDocument();
  });

  it("toggles a widget's visibility when the eye button is clicked", () => {
    renderWithProvider(<DashboardCustomizationPanel />);
    fireEvent.click(screen.getByRole("button", { name: /customize dashboard/i }));

    const hideBtn = screen.getByRole("button", {
      name: /hide overview kpi cards/i,
    });
    fireEvent.click(hideBtn);

    // After hiding, the button label should flip to "Show".
    expect(
      screen.getByRole("button", { name: /show overview kpi cards/i })
    ).toBeInTheDocument();
  });
});

// ── Theme controls ────────────────────────────────────────────────────────────

describe("DashboardCustomizationPanel – theme controls", () => {
  it("renders accent colour buttons", () => {
    renderWithProvider(<DashboardCustomizationPanel />);
    fireEvent.click(screen.getByRole("button", { name: /customize dashboard/i }));

    expect(screen.getByRole("button", { name: /pink accent color/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /purple accent color/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /blue accent color/i })).toBeInTheDocument();
  });

  it("renders card density buttons", () => {
    renderWithProvider(<DashboardCustomizationPanel />);
    fireEvent.click(screen.getByRole("button", { name: /customize dashboard/i }));

    expect(screen.getByRole("button", { name: /default/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /compact/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /spacious/i })).toBeInTheDocument();
  });

  it("renders the Show KPI Metrics toggle", () => {
    renderWithProvider(<DashboardCustomizationPanel />);
    fireEvent.click(screen.getByRole("button", { name: /customize dashboard/i }));

    expect(screen.getByText("Show KPI Metrics")).toBeInTheDocument();
  });
});

// ── Reset to defaults ─────────────────────────────────────────────────────────

describe("DashboardCustomizationPanel – reset to defaults", () => {
  it("renders the reset button inside the open panel", () => {
    renderWithProvider(<DashboardCustomizationPanel />);
    fireEvent.click(screen.getByRole("button", { name: /customize dashboard/i }));

    expect(
      screen.getByRole("button", { name: /reset to defaults/i })
    ).toBeInTheDocument();
  });

  it("re-shows a previously hidden widget after reset", () => {
    renderWithProvider(<DashboardCustomizationPanel />);
    fireEvent.click(screen.getByRole("button", { name: /customize dashboard/i }));

    // Hide a widget first.
    fireEvent.click(screen.getByRole("button", { name: /hide overview kpi cards/i }));
    expect(
      screen.getByRole("button", { name: /show overview kpi cards/i })
    ).toBeInTheDocument();

    // Reset – the widget should be visible again.
    fireEvent.click(screen.getByRole("button", { name: /reset to defaults/i }));
    expect(
      screen.getByRole("button", { name: /hide overview kpi cards/i })
    ).toBeInTheDocument();
  });
});

// ── Context error boundary (edge case) ───────────────────────────────────────

describe("DashboardCustomizationPanel – edge case: missing provider", () => {
  it("throws when rendered outside DashboardCustomizationProvider", () => {
    // Suppress React's noisy error boundary console output.
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<DashboardCustomizationPanel />)).toThrow(
      /useDashboardCustomization must be used within/i
    );

    consoleSpy.mockRestore();
  });
});
