import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import AppearanceSettingsPage from "@/app/dashboard/settings/appearance/page";
import { toast } from "sonner";

describe("AppearanceSettingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("renders the theme choices and the live preview", async () => {
    render(<AppearanceSettingsPage />);

    expect(screen.getByRole("heading", { name: "Appearance" })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Theme" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /^light/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /^dark/i })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /^match system/i })).toBeInTheDocument();
    expect(screen.getByTestId("theme-preview")).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.getByRole("radio", { name: /^match system/i })).toBeEnabled()
    );
  });

  it("selects a theme and shows a confirmation toast", async () => {
    render(<AppearanceSettingsPage />);

    await waitFor(() => expect(screen.getByRole("radio", { name: /^dark/i })).toBeEnabled());
    fireEvent.click(screen.getByRole("radio", { name: /^dark/i }));

    expect(screen.getByRole("radio", { name: /^dark/i })).toBeChecked();
    expect(toast.success).toHaveBeenCalledWith("Appearance set to dark.");
    expect(screen.getByTestId("theme-preview")).toHaveAttribute("data-theme-state", "dark");
  });

  it("has no critical axe violations", async () => {
    const { container } = render(<AppearanceSettingsPage />);
    await waitFor(() => expect(screen.getByRole("radio", { name: /^light/i })).toBeEnabled());

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
