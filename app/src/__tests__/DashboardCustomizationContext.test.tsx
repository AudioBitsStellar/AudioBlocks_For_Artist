import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { axe } from "vitest-axe";
import {
  DashboardCustomizationProvider,
  useDashboardCustomization,
  type DashboardWidget,
} from "@/context/DashboardCustomizationContext";

const STORAGE_KEY = "audioblocks-dashboard-customization";

function TestComponent() {
  const { widgets, theme, toggleWidget, reorderWidgets, setTheme, resetToDefaults } =
    useDashboardCustomization();

  return (
    <div>
      <ul aria-label="Widgets">
        {widgets.map((w: DashboardWidget) => (
          <li key={w.id} data-testid={`widget-${w.id}`}>
            <label>
              <input
                type="checkbox"
                checked={w.visible}
                onChange={() => toggleWidget(w.id)}
                aria-label={`Toggle ${w.label}`}
              />
              {w.label} (order {w.order})
            </label>
          </li>
        ))}
      </ul>
      <p data-testid="accent-color">{theme.accentColor}</p>
      <p data-testid="card-style">{theme.cardStyle}</p>
      <p data-testid="show-metrics">{theme.showMetrics ? "true" : "false"}</p>
      <button onClick={() => reorderWidgets(0, 2)} data-testid="reorder-button">
        Reorder
      </button>
      <button onClick={() => setTheme({ cardStyle: "compact" })} data-testid="compact-button">
        Compact
      </button>
      <button onClick={resetToDefaults} data-testid="reset-button">
        Reset
      </button>
    </div>
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe("DashboardCustomizationContext (#969)", () => {
  describe("default state", () => {
    it("exposes the default widgets and theme when nothing is persisted", () => {
      render(
        <DashboardCustomizationProvider>
          <TestComponent />
        </DashboardCustomizationProvider>
      );

      expect(screen.getByTestId("widget-overview-cards")).toHaveTextContent(
        "Overview KPI Cards (order 0)"
      );
      expect(screen.getByTestId("accent-color")).toHaveTextContent("#D2045B");
      expect(screen.getByTestId("card-style")).toHaveTextContent("default");
      expect(screen.getByTestId("show-metrics")).toHaveTextContent("true");
    });

    it("renders every default widget as visible", () => {
      render(
        <DashboardCustomizationProvider>
          <TestComponent />
        </DashboardCustomizationProvider>
      );

      expect(screen.getByLabelText("Toggle Overview KPI Cards")).toBeChecked();
      expect(screen.getByLabelText("Toggle Comments")).toBeChecked();
    });
  });

  describe("hydration from storage", () => {
    it("merges a saved widget's visibility and order over the default", () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          widgets: [{ id: "earnings", label: "Earnings & Royalties", visible: false, order: 0 }],
          theme: { accentColor: "#00FF00", cardStyle: "spacious", showMetrics: false },
        })
      );

      render(
        <DashboardCustomizationProvider>
          <TestComponent />
        </DashboardCustomizationProvider>
      );

      expect(screen.getByLabelText("Toggle Earnings & Royalties")).not.toBeChecked();
      expect(screen.getByTestId("accent-color")).toHaveTextContent("#00FF00");
      expect(screen.getByTestId("card-style")).toHaveTextContent("spacious");
      expect(screen.getByTestId("show-metrics")).toHaveTextContent("false");
    });

    it("falls back to the defaults when stored JSON is malformed", () => {
      localStorage.setItem(STORAGE_KEY, "{not-json");

      render(
        <DashboardCustomizationProvider>
          <TestComponent />
        </DashboardCustomizationProvider>
      );

      expect(screen.getByTestId("accent-color")).toHaveTextContent("#D2045B");
    });
  });

  describe("toggleWidget", () => {
    it("flips a widget's visibility and persists the change", () => {
      render(
        <DashboardCustomizationProvider>
          <TestComponent />
        </DashboardCustomizationProvider>
      );

      fireEvent.click(screen.getByLabelText("Toggle Overview KPI Cards"));

      expect(screen.getByLabelText("Toggle Overview KPI Cards")).not.toBeChecked();

      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
      const saved_widget = saved.widgets.find((w: DashboardWidget) => w.id === "overview-cards");
      expect(saved_widget.visible).toBe(false);
    });
  });

  describe("reorderWidgets", () => {
    it("moves a widget to a new index and renumbers order", () => {
      render(
        <DashboardCustomizationProvider>
          <TestComponent />
        </DashboardCustomizationProvider>
      );

      fireEvent.click(screen.getByTestId("reorder-button"));

      // overview-cards (index 0) moved to index 2: earnings and
      // platform-revenue should now lead, each renumbered from 0.
      expect(screen.getByTestId("widget-earnings")).toHaveTextContent("(order 0)");
      expect(screen.getByTestId("widget-platform-revenue")).toHaveTextContent("(order 1)");
      expect(screen.getByTestId("widget-overview-cards")).toHaveTextContent("(order 2)");
    });
  });

  describe("setTheme", () => {
    it("merges a partial theme update and persists it", () => {
      render(
        <DashboardCustomizationProvider>
          <TestComponent />
        </DashboardCustomizationProvider>
      );

      fireEvent.click(screen.getByTestId("compact-button"));

      expect(screen.getByTestId("card-style")).toHaveTextContent("compact");
      // Unrelated theme fields are preserved.
      expect(screen.getByTestId("accent-color")).toHaveTextContent("#D2045B");

      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(saved.theme.cardStyle).toBe("compact");
    });
  });

  describe("resetToDefaults", () => {
    it("restores default widgets and theme after changes", () => {
      render(
        <DashboardCustomizationProvider>
          <TestComponent />
        </DashboardCustomizationProvider>
      );

      fireEvent.click(screen.getByLabelText("Toggle Overview KPI Cards"));
      fireEvent.click(screen.getByTestId("compact-button"));
      fireEvent.click(screen.getByTestId("reset-button"));

      expect(screen.getByLabelText("Toggle Overview KPI Cards")).toBeChecked();
      expect(screen.getByTestId("card-style")).toHaveTextContent("default");

      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(saved.theme.cardStyle).toBe("default");
    });
  });

  describe("useDashboardCustomization without a provider", () => {
    it("throws a descriptive error", () => {
      // Suppress the expected React error boundary console noise.
      const spy = vi.spyOn(console, "error").mockImplementation(() => {});

      expect(() => render(<TestComponent />)).toThrow(
        "useDashboardCustomization must be used within DashboardCustomizationProvider"
      );

      spy.mockRestore();
    });
  });

  describe("accessibility", () => {
    it("has no axe violations", async () => {
      const { container } = render(
        <DashboardCustomizationProvider>
          <TestComponent />
        </DashboardCustomizationProvider>
      );

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
