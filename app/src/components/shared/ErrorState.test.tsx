import type React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ErrorState from "./ErrorState";

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("ErrorState", () => {
  it("renders the title and description as an alert", () => {
    render(<ErrorState title="Unable to load your albums" description="Something went wrong." />);

    const alert = screen.getByRole("alert");
    expect(alert).toBeInTheDocument();
    expect(screen.getByText("Unable to load your albums")).toBeInTheDocument();
    expect(screen.getByText("Something went wrong.")).toBeInTheDocument();
  });

  it("renders no recovery action when retryLabel is omitted", () => {
    render(<ErrorState title="Error" description="Failed" onRetry={() => {}} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("renders no recovery action when retryLabel has neither onRetry nor retryHref", () => {
    render(<ErrorState title="Error" description="Failed" retryLabel="Retry" />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("renders a retry button and calls onRetry when clicked", () => {
    const onRetry = vi.fn();
    render(
      <ErrorState title="Error" description="Failed" retryLabel="Try again" onRetry={onRetry} />
    );

    const button = screen.getByRole("button", { name: "Try again" });
    fireEvent.click(button);

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders a retry link pointing at retryHref instead of a button", () => {
    render(
      <ErrorState
        title="Error"
        description="Failed"
        retryLabel="Go to dashboard"
        retryHref="/dashboard"
      />
    );

    const link = screen.getByRole("link", { name: "Go to dashboard" });
    expect(link).toHaveAttribute("href", "/dashboard");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("prefers the link action over a button when both onRetry and retryHref are given", () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        title="Error"
        description="Failed"
        retryLabel="Retry"
        onRetry={onRetry}
        retryHref="/dashboard"
      />
    );

    expect(screen.getByRole("link", { name: "Retry" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("appends a custom className to the alert container", () => {
    render(<ErrorState title="Error" description="Failed" className="custom-class" />);

    expect(screen.getByRole("alert")).toHaveClass("custom-class");
  });
});
