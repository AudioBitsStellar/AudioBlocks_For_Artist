/**
 * Behaviour and accessibility tests for the notification preferences page
 * (#161, #181).
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import NotificationPreferencesPage from "@/app/dashboard/settings/notifications/page";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NOTIFICATION_EVENT_LABELS,
  saveNotificationPreferences,
} from "@/services/notificationPreferences";

const STORAGE_KEY = "audioblocks:notification-preferences:v1";

describe("NotificationPreferencesPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("does not mark stored non-default preferences as unsaved", async () => {
    saveNotificationPreferences({
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      newFan: { email: true, inApp: true },
    });

    render(<NotificationPreferencesPage />);

    await waitFor(() => {
      expect(screen.getByText("Up to date.")).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /save preferences/i })).toBeDisabled();
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it("marks the form dirty after a toggle and clean again after save", async () => {
    render(<NotificationPreferencesPage />);

    await waitFor(() => {
      expect(screen.getByText("Up to date.")).toBeInTheDocument();
    });

    const firstToggle = screen.getByRole("switch", {
      name: `Email notifications for ${NOTIFICATION_EVENT_LABELS.newFan.title}`,
    });
    await userEvent.click(firstToggle);

    expect(screen.getByText("Unsaved changes.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /save preferences/i })).toBeEnabled();

    await userEvent.click(screen.getByRole("button", { name: /save preferences/i }));

    await waitFor(() => {
      expect(screen.getByText("Preferences saved successfully.")).toBeInTheDocument();
    });
    expect(screen.getByText("Up to date.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /save preferences/i })).toBeDisabled();
  });

  it("marks the form dirty when reset differs from what was saved", async () => {
    saveNotificationPreferences({
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      newFan: { email: true, inApp: true },
    });

    render(<NotificationPreferencesPage />);

    await waitFor(() => {
      expect(screen.getByText("Up to date.")).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole("button", { name: /reset to defaults/i }));

    expect(screen.getByText("Unsaved changes.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /save preferences/i })).toBeEnabled();
  });

  it("gives every toggle an accessible name and hint", async () => {
    render(<NotificationPreferencesPage />);

    await waitFor(() => {
      expect(screen.getByText("Up to date.")).toBeInTheDocument();
    });

    const switches = screen.getAllByRole("switch");
    expect(switches).toHaveLength(Object.keys(NOTIFICATION_EVENT_LABELS).length * 2);
    for (const toggle of switches) {
      expect(toggle).toHaveAccessibleName();
      expect(toggle.getAttribute("aria-describedby")).toBeTruthy();
    }
  });

  it("passes an automated axe-core audit", async () => {
    const { container } = render(<NotificationPreferencesPage />);

    await waitFor(() => {
      expect(screen.getByText("Up to date.")).toBeInTheDocument();
    });

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
