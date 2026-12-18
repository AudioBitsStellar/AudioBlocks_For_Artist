import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import GoToTopButton from "@/components/common/home/GoToTopButton";

beforeEach(() => {
  Object.defineProperty(window, "scrollY", { writable: true, configurable: true, value: 0 });
  window.scrollTo = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
});

function fireScroll(y: number) {
  Object.defineProperty(window, "scrollY", { writable: true, configurable: true, value: y });
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
}

describe("GoToTopButton", () => {
  it("is not visible on initial render (scrollY = 0)", () => {
    render(<GoToTopButton />);
    expect(screen.queryByRole("button", { name: /scroll to top/i })).not.toBeInTheDocument();
  });

  it("becomes visible when scrollY exceeds 200", () => {
    render(<GoToTopButton />);
    fireScroll(201);
    expect(screen.getByRole("button", { name: /scroll to top/i })).toBeInTheDocument();
  });

  it("hides again when scrollY drops back to 0", () => {
    render(<GoToTopButton />);
    fireScroll(201);
    expect(screen.getByRole("button", { name: /scroll to top/i })).toBeInTheDocument();
    fireScroll(0);
    expect(screen.queryByRole("button", { name: /scroll to top/i })).not.toBeInTheDocument();
  });

  it("calls window.scrollTo with smooth behavior when clicked", async () => {
    render(<GoToTopButton />);
    fireScroll(300);
    await userEvent.click(screen.getByRole("button", { name: /scroll to top/i }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });
});
