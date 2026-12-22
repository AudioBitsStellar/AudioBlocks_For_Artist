import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import OfflineIndicator from "@/components/OfflineIndicator";

// ── navigator.onLine helpers ──────────────────────────────────────────────────

function setOnline(value: boolean) {
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    get: () => value,
  });
}

beforeEach(() => {
  // Default to online so the banner is hidden unless a test overrides this.
  setOnline(true);
  vi.clearAllMocks();
});

afterEach(() => {
  setOnline(true);
});

// ── Happy path: online ────────────────────────────────────────────────────────

describe("OfflineIndicator – online state", () => {
  it("renders nothing when the browser is online", () => {
    setOnline(true);
    const { container } = render(<OfflineIndicator />);

    expect(container.firstChild).toBeNull();
  });

  it("hides the banner after the 'online' event fires", () => {
    setOnline(false);
    render(<OfflineIndicator />);

    expect(screen.getByTestId("offline-indicator")).toBeInTheDocument();

    act(() => {
      setOnline(true);
      window.dispatchEvent(new Event("online"));
    });

    expect(screen.queryByTestId("offline-indicator")).not.toBeInTheDocument();
  });
});

// ── Happy path: offline ───────────────────────────────────────────────────────

describe("OfflineIndicator – offline state", () => {
  it("renders the banner when the browser is offline on mount", () => {
    setOnline(false);
    render(<OfflineIndicator />);

    expect(screen.getByTestId("offline-indicator")).toBeInTheDocument();
  });

  it("displays the offline message text", () => {
    setOnline(false);
    render(<OfflineIndicator />);

    expect(screen.getByText(/you're offline/i)).toBeInTheDocument();
    expect(screen.getByText(/cached content/i)).toBeInTheDocument();
  });

  it("banner has role='status' and aria-live='polite'", () => {
    setOnline(false);
    render(<OfflineIndicator />);

    const banner = screen.getByRole("status");
    expect(banner).toBeInTheDocument();
    expect(banner).toHaveAttribute("aria-live", "polite");
  });

  it("shows the banner when the 'offline' event fires while initially online", () => {
    setOnline(true);
    render(<OfflineIndicator />);

    expect(screen.queryByTestId("offline-indicator")).not.toBeInTheDocument();

    act(() => {
      setOnline(false);
      window.dispatchEvent(new Event("offline"));
    });

    expect(screen.getByTestId("offline-indicator")).toBeInTheDocument();
  });
});

// ── Event listener cleanup ────────────────────────────────────────────────────

describe("OfflineIndicator – event listener lifecycle", () => {
  it("adds and removes event listeners correctly", () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");

    setOnline(true);
    const { unmount } = render(<OfflineIndicator />);

    expect(addSpy).toHaveBeenCalledWith("online", expect.any(Function));
    expect(addSpy).toHaveBeenCalledWith("offline", expect.any(Function));

    unmount();

    expect(removeSpy).toHaveBeenCalledWith("online", expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith("offline", expect.any(Function));

    addSpy.mockRestore();
    removeSpy.mockRestore();
  });

  it("registers a visibilitychange listener on document", () => {
    const addSpy = vi.spyOn(document, "addEventListener");
    const removeSpy = vi.spyOn(document, "removeEventListener");

    setOnline(true);
    const { unmount } = render(<OfflineIndicator />);

    expect(addSpy).toHaveBeenCalledWith("visibilitychange", expect.any(Function));

    unmount();

    expect(removeSpy).toHaveBeenCalledWith("visibilitychange", expect.any(Function));

    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});

// ── Edge case: visibility change ──────────────────────────────────────────────

describe("OfflineIndicator – visibilitychange edge case", () => {
  it("re-reads navigator.onLine when the tab becomes visible and shows the banner if offline", () => {
    setOnline(true);
    render(<OfflineIndicator />);
    expect(screen.queryByTestId("offline-indicator")).not.toBeInTheDocument();

    act(() => {
      setOnline(false);
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(screen.getByTestId("offline-indicator")).toBeInTheDocument();
  });
});
