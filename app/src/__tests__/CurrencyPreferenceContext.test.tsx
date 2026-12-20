import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { axe } from "vitest-axe";
import {
  CurrencyPreferenceProvider,
  useCurrencyPreference,
} from "@/context/CurrencyPreferenceContext";

const STORAGE_KEY = "audioblocks:currency-preference:v1";

function TestComponent() {
  const { currency, displayFormat, setCurrency, setDisplayFormat, savePreference } =
    useCurrencyPreference();

  return (
    <div>
      <p data-testid="currency">{currency}</p>
      <p data-testid="display-format">{displayFormat}</p>
      <button onClick={() => setCurrency("EUR")} data-testid="set-eur">
        Set EUR
      </button>
      <button onClick={() => setDisplayFormat("code")} data-testid="set-code-format">
        Use code
      </button>
      <button
        onClick={() => savePreference({ currency: "GBP", displayFormat: "symbol" })}
        data-testid="save-gbp"
      >
        Save GBP
      </button>
    </div>
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe("CurrencyPreferenceContext (#968)", () => {
  describe("default state", () => {
    it("defaults to USD with symbol display when nothing is persisted", () => {
      render(
        <CurrencyPreferenceProvider>
          <TestComponent />
        </CurrencyPreferenceProvider>
      );

      expect(screen.getByTestId("currency")).toHaveTextContent("USD");
      expect(screen.getByTestId("display-format")).toHaveTextContent("symbol");
    });
  });

  describe("hydration from storage", () => {
    it("loads a persisted preference on mount", async () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ currency: "NGN", displayFormat: "code" }));

      render(
        <CurrencyPreferenceProvider>
          <TestComponent />
        </CurrencyPreferenceProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId("currency")).toHaveTextContent("NGN");
        expect(screen.getByTestId("display-format")).toHaveTextContent("code");
      });
    });

    it("falls back to defaults when stored JSON is malformed", async () => {
      localStorage.setItem(STORAGE_KEY, "{not-json");

      render(
        <CurrencyPreferenceProvider>
          <TestComponent />
        </CurrencyPreferenceProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId("currency")).toHaveTextContent("USD");
      });
    });

    it("fills missing fields from the stored object with defaults", async () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ currency: "EUR" }));

      render(
        <CurrencyPreferenceProvider>
          <TestComponent />
        </CurrencyPreferenceProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId("currency")).toHaveTextContent("EUR");
        expect(screen.getByTestId("display-format")).toHaveTextContent("symbol");
      });
    });
  });

  describe("setCurrency / setDisplayFormat", () => {
    it("updates the currency in state without persisting it", () => {
      render(
        <CurrencyPreferenceProvider>
          <TestComponent />
        </CurrencyPreferenceProvider>
      );

      fireEvent.click(screen.getByTestId("set-eur"));

      expect(screen.getByTestId("currency")).toHaveTextContent("EUR");
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it("updates the display format in state without persisting it", () => {
      render(
        <CurrencyPreferenceProvider>
          <TestComponent />
        </CurrencyPreferenceProvider>
      );

      fireEvent.click(screen.getByTestId("set-code-format"));

      expect(screen.getByTestId("display-format")).toHaveTextContent("code");
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });
  });

  describe("savePreference", () => {
    it("updates state and persists the new preference to localStorage", async () => {
      render(
        <CurrencyPreferenceProvider>
          <TestComponent />
        </CurrencyPreferenceProvider>
      );

      await act(async () => {
        fireEvent.click(screen.getByTestId("save-gbp"));
      });

      expect(screen.getByTestId("currency")).toHaveTextContent("GBP");
      expect(screen.getByTestId("display-format")).toHaveTextContent("symbol");
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}")).toEqual({
        currency: "GBP",
        displayFormat: "symbol",
      });
    });
  });

  describe("useCurrencyPreference without a provider", () => {
    it("throws a descriptive error", () => {
      const spy = vi.spyOn(console, "error").mockImplementation(() => {});

      expect(() => render(<TestComponent />)).toThrow(
        "useCurrencyPreference must be used within CurrencyPreferenceProvider"
      );

      spy.mockRestore();
    });
  });

  describe("accessibility", () => {
    it("has no axe violations", async () => {
      const { container } = render(
        <CurrencyPreferenceProvider>
          <TestComponent />
        </CurrencyPreferenceProvider>
      );

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
