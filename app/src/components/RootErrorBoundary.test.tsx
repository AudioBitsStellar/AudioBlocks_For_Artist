import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, afterEach } from "vitest";
import RootErrorBoundary from "./RootErrorBoundary";

let shouldThrow = true;

function FlakyChild() {
  if (shouldThrow) throw new Error("layout failed");
  return <div>app content</div>;
}

describe("RootErrorBoundary", () => {
  afterEach(() => {
    shouldThrow = true;
    vi.restoreAllMocks();
  });

  it("renders children on the happy path", () => {
    shouldThrow = false;
    render(
      <RootErrorBoundary>
        <FlakyChild />
      </RootErrorBoundary>,
    );

    expect(screen.getByText("app content")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /try again/i })).not.toBeInTheDocument();
  });

  it("renders the branded error page when a child throws", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <RootErrorBoundary>
        <FlakyChild />
      </RootErrorBoundary>,
    );

    expect(screen.getByRole("heading", { name: /unexpected error/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /dashboard/i })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: /home/i })).toHaveAttribute("href", "/");
    expect(screen.queryByText("app content")).not.toBeInTheDocument();
  });

  it("retries and re-renders children after the failure clears", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <RootErrorBoundary>
        <FlakyChild />
      </RootErrorBoundary>,
    );
    expect(screen.getByRole("heading", { name: /unexpected error/i })).toBeInTheDocument();

    shouldThrow = false;
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));

    expect(screen.getByText("app content")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /unexpected error/i })).not.toBeInTheDocument();
  });

  it("exposes keyboard-reachable recovery controls on the error page", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <RootErrorBoundary>
        <FlakyChild />
      </RootErrorBoundary>,
    );

    const retry = screen.getByRole("button", { name: /try again/i });
    retry.focus();
    expect(retry).toHaveFocus();
    fireEvent.keyDown(retry, { key: "Enter", code: "Enter", keyCode: 13 });
  });
});
