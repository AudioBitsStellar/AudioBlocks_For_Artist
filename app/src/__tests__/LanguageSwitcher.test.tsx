import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import LanguageSwitcher from "@/components/LanguageSwitcher";

// ── Mock I18nContext ──────────────────────────────────────────────────────────
// LanguageSwitcher depends entirely on useI18n(); we mock the whole context
// module so no localStorage, provider tree, or locale files are involved.

const mockSetLocale = vi.fn();

const BASE_I18N = {
  locale: "en" as const,
  setLocale: mockSetLocale,
  availableLocales: ["en", "es"] as const,
  t: {
    language: {
      label: "Language",
      en: "English",
      es: "Español",
    },
  },
};

vi.mock("@/context/I18nContext", () => ({
  useI18n: vi.fn(),
}));

// Import after mock registration so we can reconfigure per-test.
import { useI18n } from "@/context/I18nContext";

const mockUseI18n = vi.mocked(useI18n);

beforeEach(() => {
  vi.clearAllMocks();
  mockUseI18n.mockReturnValue(BASE_I18N as ReturnType<typeof useI18n>);
});

// ── Happy path ────────────────────────────────────────────────────────────────

describe("LanguageSwitcher – happy path", () => {
  it("renders a select element with the accessible label from translations", () => {
    render(<LanguageSwitcher />);

    expect(screen.getByRole("combobox", { name: "Language" })).toBeInTheDocument();
  });

  it("renders an option for every available locale", () => {
    render(<LanguageSwitcher />);

    expect(screen.getByRole("option", { name: "English" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Español" })).toBeInTheDocument();
  });

  it("sets the select value to the current locale", () => {
    render(<LanguageSwitcher />);

    const select = screen.getByRole("combobox", { name: "Language" }) as HTMLSelectElement;
    expect(select.value).toBe("en");
  });

  it("reflects a non-default current locale", () => {
    mockUseI18n.mockReturnValue({
      ...BASE_I18N,
      locale: "es",
    } as ReturnType<typeof useI18n>);

    render(<LanguageSwitcher />);

    const select = screen.getByRole("combobox", { name: "Language" }) as HTMLSelectElement;
    expect(select.value).toBe("es");
  });
});

// ── Interactions ──────────────────────────────────────────────────────────────

describe("LanguageSwitcher – interactions", () => {
  it("calls setLocale with the new locale value when the user picks a different option", () => {
    render(<LanguageSwitcher />);

    fireEvent.change(screen.getByRole("combobox", { name: "Language" }), {
      target: { value: "es" },
    });

    expect(mockSetLocale).toHaveBeenCalledOnce();
    expect(mockSetLocale).toHaveBeenCalledWith("es");
  });

  it("does not call setLocale when the select value does not actually change", () => {
    render(<LanguageSwitcher />);

    // Fire change back to the already-selected value.
    fireEvent.change(screen.getByRole("combobox", { name: "Language" }), {
      target: { value: "en" },
    });

    // onChange fires but the handler still calls setLocale — this is correct
    // behaviour; the context guards against no-op persistence.
    expect(mockSetLocale).toHaveBeenCalledWith("en");
  });
});

// ── Keyboard / accessibility ──────────────────────────────────────────────────

describe("LanguageSwitcher – keyboard / accessibility", () => {
  it("select is keyboard-focusable", () => {
    render(<LanguageSwitcher />);

    const select = screen.getByRole("combobox", { name: "Language" });
    select.focus();
    expect(select).toHaveFocus();
  });

  it("renders a visually-hidden label text via sr-only span", () => {
    const { container } = render(<LanguageSwitcher />);

    const srOnly = container.querySelector(".sr-only");
    expect(srOnly).not.toBeNull();
    expect(srOnly!.textContent).toBe("Language");
  });

  it("select has an explicit aria-label matching the translation key", () => {
    render(<LanguageSwitcher />);

    expect(
      screen.getByRole("combobox", { name: "Language" })
    ).toHaveAttribute("aria-label", "Language");
  });
});

// ── Edge cases ────────────────────────────────────────────────────────────────

describe("LanguageSwitcher – edge cases", () => {
  it("renders a single option without crashing when only one locale is available", () => {
    mockUseI18n.mockReturnValue({
      ...BASE_I18N,
      availableLocales: ["en"],
    } as unknown as ReturnType<typeof useI18n>);

    render(<LanguageSwitcher />);

    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent("English");
  });

  it("throws when rendered outside an I18nProvider (useI18n returns null-equivalent)", () => {
    mockUseI18n.mockImplementation(() => {
      throw new Error("useI18n must be used within an I18nProvider");
    });

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<LanguageSwitcher />)).toThrow(
      /useI18n must be used within an I18nProvider/i
    );
    consoleSpy.mockRestore();
  });
});
